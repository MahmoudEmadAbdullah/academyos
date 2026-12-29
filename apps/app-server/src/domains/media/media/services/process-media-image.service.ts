import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GenerateImageVariantsService } from 'src/domains/cdn/storage/services';
import { Media, MediaDocument } from '../schemas/media.schema';
import { MediaStatus } from '@academyos/enums';

@Injectable()
export class ProcessMediaImageService {
  constructor(
    @InjectModel(Media.name) private readonly mediaModel: Model<MediaDocument>,
    private readonly generateImageVariantsService: GenerateImageVariantsService,
  ) {}

  async execute(mediaId: string): Promise<void> {
    const media = await this.mediaModel.findOne({
      _id: new Types.ObjectId(mediaId),
      status: MediaStatus.READY,
      deleted: false,
      processedAt: null,
    });
    if (!media) return;

    const result = await this.generateImageVariantsService.execute({
      key: media.path,
      mimetype: media.mimetype,
    });

    if (!result) return;

    media.width = result.width;
    media.height = result.height;
    media.variants = result.variants.map(({ width, height, key }) => ({
      width,
      height,
      path: key,
    }));
    media.processedAt = new Date();
    await media.save();
  }
}
