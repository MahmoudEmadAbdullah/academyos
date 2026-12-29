import { Injectable } from '@nestjs/common';
import { PROCESSABLE_IMAGE_MIMES } from 'src/shared/constants';
import { VerifyUploadedObjectService } from 'src/domains/cdn/storage/services';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { MediaDocument } from '../schemas/media.schema';
import { ConfirmMediaUploadDto } from '../dto/confirm-media-upload.dto';
import { AssertMediaBelongsToPlatformService } from './assert-media-belongs-to-platform.service';
import { MediaKind, MediaStatus, StreamStatus } from '@academyos/enums';

@Injectable()
export class ConfirmMediaUploadService {
  constructor(
    private readonly assertMediaBelongsToPlatformService: AssertMediaBelongsToPlatformService,
    private readonly verifyUploadedObjectService: VerifyUploadedObjectService,
    private readonly rabbitMqService: RabbitMqService,
  ) {}

  async execute(
    mediaId: string,
    platformId: string,
    data: ConfirmMediaUploadDto,
  ): Promise<MediaDocument> {
    const media = await this.assertMediaBelongsToPlatformService.execute(
      mediaId,
      platformId,
    );
    if (media.status === MediaStatus.READY) return media;

    await this.verifyUploadedObjectService.execute({
      key: media.path,
      sizeInBytes: media.sizeInBytes,
      mimetype: media.mimetype,
    });

    media.status = MediaStatus.READY;
    media.width = data.width ?? null;
    media.height = data.height ?? null;
    media.durationSec = data.durationSec ?? null;
    if (media.kind === MediaKind.VIDEO) {
      media.stream = {
        status: StreamStatus.PROCESSING,
        path: null,
        key: null,
        durationSec: null,
        heights: [],
        error: null,
        readyAt: null,
      };
    }
    await media.save();

    if (
      media.kind === MediaKind.IMAGE &&
      PROCESSABLE_IMAGE_MIMES.includes(media.mimetype)
    ) {
      await this.rabbitMqService.pushToQueue(
        QUEUES.MEDIA_PROCESS_IMAGE,
        { media: String(media._id) },
        { useDLQ: true },
      );
    }

    if (media.kind === MediaKind.VIDEO) {
      await this.rabbitMqService.pushToQueue(
        QUEUES.MEDIA_TRANSCODE_VIDEO,
        { media: String(media._id) },
        { useDLQ: true },
      );
    }

    return media;
  }
}
