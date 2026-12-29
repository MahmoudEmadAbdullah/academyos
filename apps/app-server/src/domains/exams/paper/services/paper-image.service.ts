import { Injectable, Logger } from '@nestjs/common';
import type { Sharp, SharpOptions } from 'sharp';
import { GrayImage } from '../utils/scan-image.util';
import { PdfPageImage } from '../utils/pdf-images.util';

type SharpFactory = (
  input?: Buffer | Uint8Array,
  options?: SharpOptions,
) => Sharp;

const READ_MAX_SIDE = 2600;

@Injectable()
export class PaperImageService {
  private readonly logger = new Logger(PaperImageService.name);
  private sharp: Promise<SharpFactory | null> | null = null;

  async toGray(
    input: { kind: 'file'; bytes: Buffer } | PdfPageImage,
  ): Promise<GrayImage | null> {
    const sharp = await this.loadSharp();
    if (!sharp) return null;

    try {
      const base =
        input.kind === 'raw'
          ? sharp(input.bytes, {
              raw: {
                width: input.width,
                height: input.height,
                channels: input.channels,
              },
            })
          : sharp(input.bytes).rotate();

      const { data, info } = await base
        .greyscale()
        .resize({
          width: READ_MAX_SIDE,
          height: READ_MAX_SIDE,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .raw()
        .toBuffer({ resolveWithObject: true });

      if (info.channels === 1)
        return {
          width: info.width,
          height: info.height,
          data: new Uint8Array(data),
        };
      const gray = new Uint8Array(info.width * info.height);
      for (let i = 0; i < gray.length; i++) gray[i] = data[i * info.channels];
      return { width: info.width, height: info.height, data: gray };
    } catch (error) {
      this.logger.warn(`paper image not decoded · ${(error as Error).message}`);
      return null;
    }
  }

  async toPng(image: GrayImage): Promise<Buffer | null> {
    const sharp = await this.loadSharp();
    if (!sharp) return null;
    return sharp(Buffer.from(image.data), {
      raw: { width: image.width, height: image.height, channels: 1 },
    })
      .png({ compressionLevel: 9 })
      .toBuffer();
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
          `⏭️ التصحيح الورقي متوقّف — sharp مش متاح على النظام ده: ${error.message}`,
        );
        return null;
      });
    return this.sharp;
  }
}
