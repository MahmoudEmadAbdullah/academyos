import { Injectable, Logger } from '@nestjs/common';
import type { Sharp, SharpOptions } from 'sharp';
import {
  CDN_IMMUTABLE_CACHE,
  IMAGE_VARIANT_QUALITY,
  IMAGE_VARIANT_WIDTHS,
  PROCESSABLE_IMAGE_MIMES,
} from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';

export interface ImageVariant {
  width: number;
  height: number;
  key: string;
}

export interface ProcessedImage {
  width: number;
  height: number;
  variants: ImageVariant[];
}

type SharpFactory = (input?: Buffer, options?: SharpOptions) => Sharp;

@Injectable()
export class GenerateImageVariantsService {
  private readonly logger = new Logger(GenerateImageVariantsService.name);
  private sharp: Promise<SharpFactory | null> | null = null;

  constructor(private readonly awsS3Service: AwsS3Service) {}

  async execute(input: {
    key: string;
    mimetype: string;
  }): Promise<ProcessedImage | null> {
    if (!PROCESSABLE_IMAGE_MIMES.includes(input.mimetype)) return null;

    const sharp = await this.loadSharp();
    if (!sharp) return null;

    const original = await this.awsS3Service.getFile({ key: input.key });
    const meta = await sharp(original).metadata();
    const width = meta.autoOrient?.width ?? meta.width ?? 0;
    const height = meta.autoOrient?.height ?? meta.height ?? 0;
    if (!width || !height) return null;

    const widths: number[] = IMAGE_VARIANT_WIDTHS.filter(
      (size) => size < width,
    );
    if (!widths.length) widths.push(width);

    const folder = input.key.replace(/\.[^./]+$/, '');
    const variants: ImageVariant[] = [];

    for (const target of widths) {
      const { data, info } = await sharp(original)
        .rotate()
        .resize({ width: target, withoutEnlargement: true })
        .webp({ quality: IMAGE_VARIANT_QUALITY })
        .toBuffer({ resolveWithObject: true });

      const key = `${folder}/w${target}.webp`;
      await this.awsS3Service.uploadFile({
        key,
        file: data,
        contentType: 'image/webp',
        cacheControl: CDN_IMMUTABLE_CACHE,
      });
      variants.push({ width: info.width, height: info.height, key });
    }

    return { width, height, variants };
  }

  private loadSharp(): Promise<SharpFactory | null> {
    this.sharp ??= import('sharp')
      .then(
        (module) =>
          (module as { default?: SharpFactory }).default ??
          (module as unknown as SharpFactory),
      )
      .catch((error: Error) => {
        this.logger.warn(
          `⏭️ تصغير الصور متوقّف — sharp مش متاح على النظام ده: ${error.message}`,
        );
        return null;
      });
    return this.sharp;
  }
}
