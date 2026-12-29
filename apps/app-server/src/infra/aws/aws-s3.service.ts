import {
  Injectable,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { storageEndpoint } from 'src/shared/utils/cdn.util';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';

export interface S3ObjectInfo {
  sizeInBytes: number;
  contentType: string | null;
}

@Injectable()
export class AwsS3Service implements OnModuleInit {
  private readonly logger = new Logger(AwsS3Service.name);
  private s3: S3Client | null = null;
  private signer: S3Client | null = null;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const accessKeyId = this.config.get<string>('AWS_ACCESS_KEY_ID');
    const secretAccessKey = this.config.get<string>('AWS_SECRET_ACCESS_KEY');
    const region = this.config.get<string>('AWS_REGION');
    const endpoint = storageEndpoint(this.config.get<string>('AWS_ENDPOINT_URL_S3'));

    if (!accessKeyId || !secretAccessKey || !region) {
      this.logger.warn('⏭️ AWS S3 غير مفعّل (credentials غير مكتملة)');
      return;
    }

    const internal = storageEndpoint(this.config.get<string>('AWS_S3_INTERNAL_ENDPOINT'));
    const make = (url: string | undefined) => new S3Client({
      region,
      endpoint: url || undefined,
      forcePathStyle: Boolean(url),

      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    this.signer = make(endpoint);
    this.s3 = internal ? make(internal) : this.signer;

    this.logger.log(
      `✅ AWS S3 initialized in region: ${region}${
        endpoint ? ` | endpoint: ${endpoint}` : ''
      }${internal ? ` | internal: ${internal}` : ''
      }`,
    );
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'message' in error
    ) {
      return String((error as { message: unknown }).message);
    }

    return String(error);
  }

  get isConfigured(): boolean {
    return (
      this.s3 !== null &&
      Boolean(this.config.get<string>('AWS_S3_BUCKET'))
    );
  }

  private notConfigured(): never {
    throw new ServiceUnavailableException({
      code: 'STORAGE_NOT_CONFIGURED',
      message: 'رفع الملفات غير مفعّل على هذه البيئة',
    });
  }

  private get client(): S3Client {
    if (!this.s3) {
      this.notConfigured();
    }

    return this.s3;
  }

  private get signerClient(): S3Client {
    if (!this.signer) {
      this.notConfigured();
    }

    return this.signer;
  }

  private get defaultBucket(): string {
    const bucket = this.config.get<string>('AWS_S3_BUCKET');

    if (!bucket) {
      this.notConfigured();
    }

    return bucket;
  }

  async getPresignedPutUrl(input: {
    key: string;
    contentType: string;
    contentLength?: number;
    expiresInSec: number;
    bucketName?: string;
  }): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: input.bucketName ?? this.defaultBucket,
      Key: input.key,
      ContentType: input.contentType,
      ContentLength: input.contentLength,
    });

    return getSignedUrl(this.signerClient, command, {
      expiresIn: input.expiresInSec,
    });
  }

  async headObject(
    key: string,
    bucketName?: string,
  ): Promise<S3ObjectInfo | null> {
    try {
      const head = await this.client.send(
        new HeadObjectCommand({
          Bucket: bucketName ?? this.defaultBucket,
          Key: key,
        }),
      );

      return {
        sizeInBytes: head.ContentLength ?? 0,
        contentType: head.ContentType ?? null,
      };
    } catch (error: unknown) {
      const s3Error = error as {
        $metadata?: {
          httpStatusCode?: number;
        };
        name?: string;
      };

      if (
        s3Error.$metadata?.httpStatusCode === 404 ||
        s3Error.name === 'NotFound' ||
        s3Error.name === 'NoSuchKey'
      ) {
        return null;
      }

      throw error;
    }
  }

  async uploadFile({
    bucketName,
    file,
    key,
    contentType,
    cacheControl,
  }: {
    bucketName?: string;
    file: Buffer;
    key: string;
    contentType?: string;
    cacheControl?: string;
  }): Promise<{ bucket: string; key: string }> {
    const Bucket = bucketName ?? this.defaultBucket;

    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket,
          Key: key,
          Body: file,
          ContentType: contentType,
          CacheControl: cacheControl,
        }),
      );

      this.logger.log(`📤 Uploaded to S3: ${key}`);

      return {
        bucket: Bucket,
        key,
      };
    } catch (error: unknown) {
      this.logger.error(
        `❌ Error uploading to S3: ${this.getErrorMessage(error)}`,
      );

      throw error;
    }
  }

  async getFile({
    bucketName,
    key,
  }: {
    bucketName?: string;
    key: string;
  }): Promise<Buffer> {
    const Bucket = bucketName ?? this.defaultBucket;

    try {
      const data = await this.client.send(
        new GetObjectCommand({
          Bucket,
          Key: key,
        }),
      );

      if (!data.Body) {
        throw new Error(`S3 object body is empty: ${key}`);
      }

      const bytes = await data.Body.transformToByteArray();

      this.logger.log(`📥 File retrieved from S3: ${key}`);

      return Buffer.from(bytes);
    } catch (error: unknown) {
      this.logger.error(
        `❌ Error getting file from S3: ${this.getErrorMessage(error)}`,
      );

      throw error;
    }
  }

  async deleteFile({
    bucketName,
    key,
  }: {
    bucketName?: string;
    key: string;
  }): Promise<boolean> {
    const Bucket = bucketName ?? this.defaultBucket;

    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket,
          Key: key,
        }),
      );

      this.logger.log(`🗑️ File deleted from S3: ${key}`);

      return true;
    } catch (error: unknown) {
      this.logger.error(
        `❌ Error deleting file from S3: ${this.getErrorMessage(error)}`,
      );

      throw error;
    }
  }

  async getPresignedGetUrl(input: {
    key: string;
    expiresInSec: number;
    bucketName?: string;
    contentDisposition?: string;
    contentType?: string;
  }): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: input.bucketName ?? this.defaultBucket,
      Key: input.key,
      ResponseContentDisposition: input.contentDisposition,
      ResponseContentType: input.contentType,
    });
    return getSignedUrl(this.signerClient, command, { expiresIn: input.expiresInSec });
  }

  async downloadToFile({ key, path, bucketName }: { key: string; path: string; bucketName?: string }): Promise<void> {
    const data = await this.client.send(new GetObjectCommand({ Bucket: bucketName ?? this.defaultBucket, Key: key }));
    if (!data.Body) throw new Error(`S3 object body is empty: ${key}`);
    await pipeline(data.Body as Readable, createWriteStream(path));
  }

  async listKeys(prefix: string, bucketName?: string): Promise<string[]> {
    const keys: string[] = [];
    let token: string | undefined;
    do {
      const page = await this.client.send(
        new ListObjectsV2Command({ Bucket: bucketName ?? this.defaultBucket, Prefix: prefix, ContinuationToken: token }),
      );
      keys.push(...(page.Contents ?? []).map((item) => item.Key!).filter(Boolean));
      token = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (token);
    return keys;
  }
}
