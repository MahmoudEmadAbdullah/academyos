import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Media, MediaDocument } from '../schemas/media.schema';
import { openStreamKey } from '../utils/stream-key.util';
import { StreamStatus } from '@academyos/enums';

export interface OpenedStream {
  folder: string;
  durationSec: number | null;
  key?: Buffer;
}

@Injectable()
export class OpenMediaStreamService {
  constructor(@InjectModel(Media.name) private readonly mediaModel: Model<MediaDocument>) {}

  async execute(mediaId: string, platformId: string, options: { withKey?: boolean } = {}): Promise<OpenedStream> {
    const media = await this.mediaModel
      .findOne({ _id: new Types.ObjectId(mediaId), platform: new Types.ObjectId(platformId), deleted: false })
      .select('stream');
    const stream = media?.stream;
    if (!stream || stream.status !== StreamStatus.READY || !stream.path || !stream.key) {
      throw new NotFoundException('الفيديو غير جاهز بعد');
    }

    return {
      folder: stream.path,
      durationSec: stream.durationSec,
      key: options.withKey ? openStreamKey(stream.key) : undefined,
    };
  }
}
