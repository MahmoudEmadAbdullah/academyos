import { Injectable } from '@nestjs/common';
import { QUEUES } from '../../queues.constants';
import { BaseConsumer } from '../base.consumer';
import { RabbitMqChannelManager } from '../../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../../services/rabbitmq.queue.manager';
import { TranscodeMediaVideoService } from 'src/domains/media/media/services';

interface TranscodeMediaVideoMessage {
  media: string;
}

@Injectable()
export class TranscodeMediaVideoConsumer extends BaseConsumer<TranscodeMediaVideoMessage> {
  protected queueName = QUEUES.MEDIA_TRANSCODE_VIDEO;
  protected deadLetterQueueName = `${QUEUES.MEDIA_TRANSCODE_VIDEO}-dead-letter`;

  constructor(
    channelManager: RabbitMqChannelManager,
    queueManager: RabbitMqQueueManager,
    private readonly transcodeMediaVideoService: TranscodeMediaVideoService,
  ) {
    super(channelManager, queueManager);
  }

  protected async handleMessage(data: TranscodeMediaVideoMessage): Promise<void> {
    await this.transcodeMediaVideoService.execute(data.media);
  }
}
