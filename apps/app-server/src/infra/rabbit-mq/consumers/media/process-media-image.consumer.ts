import { Injectable } from '@nestjs/common';
import { QUEUES } from '../../queues.constants';
import { BaseConsumer } from '../base.consumer';
import { RabbitMqChannelManager } from '../../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../../services/rabbitmq.queue.manager';
import { ProcessMediaImageService } from 'src/domains/media/media/services';

interface ProcessMediaImageMessage {
  media: string;
}

@Injectable()
export class ProcessMediaImageConsumer extends BaseConsumer<ProcessMediaImageMessage> {
  protected queueName = QUEUES.MEDIA_PROCESS_IMAGE;
  protected deadLetterQueueName = `${QUEUES.MEDIA_PROCESS_IMAGE}-dead-letter`;

  constructor(
    channelManager: RabbitMqChannelManager,
    queueManager: RabbitMqQueueManager,
    private readonly processMediaImageService: ProcessMediaImageService,
  ) {
    super(channelManager, queueManager);
  }

  protected async handleMessage(data: ProcessMediaImageMessage): Promise<void> {
    await this.processMediaImageService.execute(data.media);
  }
}
