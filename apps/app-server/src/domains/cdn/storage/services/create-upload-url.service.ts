import { BadRequestException, Injectable } from '@nestjs/common';
import { ulid } from 'ulid';
import { MAX_FILE_SIZE_BYTES, MEDIA_UPLOAD_URL_TTL_SEC, MIME_EXTENSIONS, mediaKindFromMime } from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import { UPLOAD_POLICIES, UploadScope } from '../policies/upload-policies';
import { MediaKind, UploadPurpose } from '@academyos/enums';

export interface CreateUploadUrlInput {
  purpose: UploadPurpose;
  scope: UploadScope;
  mimetype: string;
  sizeInBytes: number;
}

export interface UploadUrl {
  key: string;
  kind: MediaKind;
  uploadUrl: string;
  expiresInSec: number;
}

@Injectable()
export class CreateUploadUrlService {
  constructor(private readonly awsS3Service: AwsS3Service) {}

  async execute(input: CreateUploadUrlInput): Promise<UploadUrl> {
    const policy = UPLOAD_POLICIES[input.purpose];

    const kind = mediaKindFromMime(input.mimetype);
    if (!kind || !policy.kinds.includes(kind) || (policy.mimes && !policy.mimes.includes(input.mimetype))) {
      throw new BadRequestException(
        `نوع الملف غير مدعوم هنا: ${input.mimetype}`,
      );
    }

    const maxBytes = policy.maxBytes?.[kind] ?? MAX_FILE_SIZE_BYTES[kind];
    if (input.sizeInBytes > maxBytes) {
      throw new BadRequestException(
        `حجم الملف يتجاوز الحد المسموح (${Math.round(maxBytes / 1024 / 1024)}MB)`,
      );
    }

    const extension = MIME_EXTENSIONS[input.mimetype] ?? '';
    const key = `${policy.visibility(kind)}/${policy.directory(input.scope)}/${ulid().toLowerCase()}${extension}`;

    const uploadUrl = await this.awsS3Service.getPresignedPutUrl({
      key,
      contentType: input.mimetype,
      contentLength: input.sizeInBytes,
      expiresInSec: MEDIA_UPLOAD_URL_TTL_SEC,
    });

    return { key, kind, uploadUrl, expiresInSec: MEDIA_UPLOAD_URL_TTL_SEC };
  }
}
