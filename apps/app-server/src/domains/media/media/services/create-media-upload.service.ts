import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateUploadUrlService } from 'src/domains/cdn/storage/services';
import { Media, MediaDocument } from '../schemas/media.schema';
import { CreateMediaUploadDto } from '../dto/create-media-upload.dto';
import { GetPlatformMediaUsageService } from './get-platform-media-usage.service';
import { MediaStatus, UploadPurpose } from '@academyos/enums';

export interface MediaUploadIntent {
  media: MediaDocument;
  uploadUrl: string;
  expiresInSec: number;
}

@Injectable()
export class CreateMediaUploadService {
  constructor(
    @InjectModel(Media.name) private readonly mediaModel: Model<MediaDocument>,
    private readonly createUploadUrlService: CreateUploadUrlService,
    private readonly getPlatformMediaUsageService: GetPlatformMediaUsageService,
  ) {}

  async execute(
    input: CreateMediaUploadDto & { uploadedBy: string },
  ): Promise<MediaUploadIntent> {
    const usage = await this.getPlatformMediaUsageService.execute(
      input.platform,
    );
    if (usage.quotaBytes !== null && usage.usedBytes + input.sizeInBytes > usage.quotaBytes) {
      throw new BadRequestException('تم تجاوز حصة التخزين للمنصة');
    }

    const upload = await this.createUploadUrlService.execute({
      purpose: UploadPurpose.PLATFORM_MEDIA,
      scope: { platform: input.platform },
      mimetype: input.mimetype,
      sizeInBytes: input.sizeInBytes,
    });

    const media = await this.mediaModel.create({
      platform: new Types.ObjectId(input.platform),
      uploadedBy: new Types.ObjectId(input.uploadedBy),
      kind: upload.kind,
      file: input.filename,
      path: upload.key,
      mimetype: input.mimetype,
      sizeInBytes: input.sizeInBytes,
      status: MediaStatus.PENDING,
    });

    return {
      media,
      uploadUrl: upload.uploadUrl,
      expiresInSec: upload.expiresInSec,
    };
  }
}
