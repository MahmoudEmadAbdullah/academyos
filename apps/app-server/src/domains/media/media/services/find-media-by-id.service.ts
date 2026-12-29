import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Media, MediaDocument } from '../schemas/media.schema';

@Injectable()
export class FindMediaByIdService {
  constructor(
    @InjectModel(Media.name) private readonly mediaModel: Model<MediaDocument>,
  ) {}

  async execute(mediaId: string): Promise<MediaDocument> {
    const query = resolveIdQuery(mediaId);
    if (!query) throw new NotFoundException('الملف غير موجود');

    const media = await this.mediaModel.findOne({ ...query, deleted: false });
    if (!media) throw new NotFoundException('الملف غير موجود');
    return media;
  }
}
