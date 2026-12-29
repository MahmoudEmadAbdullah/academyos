import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { Media, MediaDocument } from '../schemas/media.schema';
import { MediaKind, MediaStatus, StreamStatus } from '@academyos/enums';

@Injectable()
export class EnsureMediaStreamService {
  constructor(
    @InjectModel(Media.name) private readonly mediaModel: Model<MediaDocument>,
    private readonly rabbitMqService: RabbitMqService,
  ) {}

  async execute(mediaId: string, platformId: string): Promise<void> {
    const claimed = await this.mediaModel.updateOne(
      {
        _id: new Types.ObjectId(mediaId),
        platform: new Types.ObjectId(platformId),
        kind: MediaKind.VIDEO,
        status: MediaStatus.READY,
        deleted: false,
        stream: null,
      },
      {
        $set: {
          stream: { status: StreamStatus.PROCESSING, path: null, key: null, durationSec: null, heights: [], error: null, readyAt: null },
        },
      },
    );
    if (!claimed.modifiedCount) return;

    await this.rabbitMqService.pushToQueue(QUEUES.MEDIA_TRANSCODE_VIDEO, { media: mediaId }, { useDLQ: true });
  }
}
