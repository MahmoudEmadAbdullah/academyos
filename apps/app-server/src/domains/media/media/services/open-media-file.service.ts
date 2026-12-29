import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Media, MediaDocument } from '../schemas/media.schema';
import { MediaKind, MediaStatus } from '@academyos/enums';

export interface OpenedFile {
  path: string;
  file: string;
  mimetype: string;
  sizeInBytes: number;
}

@Injectable()
export class OpenMediaFileService {
  constructor(@InjectModel(Media.name) private readonly mediaModel: Model<MediaDocument>) {}

  async execute(mediaId: string, platformId: string): Promise<OpenedFile> {
    const media = await this.mediaModel
      .findOne({
        _id: new Types.ObjectId(mediaId),
        platform: new Types.ObjectId(platformId),
        kind: MediaKind.DOCUMENT,
        status: MediaStatus.READY,
        deleted: false,
      })
      .select('path file mimetype sizeInBytes');
    if (!media) throw new NotFoundException('الملف غير موجود');

    return { path: media.path, file: media.file, mimetype: media.mimetype, sizeInBytes: media.sizeInBytes };
  }
}
