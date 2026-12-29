import { Injectable } from '@nestjs/common';
import { QUEUES } from '../../queues.constants';
import { BaseConsumer } from '../base.consumer';
import { RabbitMqChannelManager } from '../../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../../services/rabbitmq.queue.manager';
import { EventMessage } from 'src/domains/events/events/dto/event.message';
import { RecordEventService } from 'src/domains/events/events/services';

@Injectable()
export class RecordEventConsumer extends BaseConsumer<EventMessage> {
  protected queueName = QUEUES.BUSINESS_EVENTS;
  protected deadLetterQueueName = `${QUEUES.BUSINESS_EVENTS}-dead-letter`;
  protected prefetchCount = 10;

  constructor(
    channelManager: RabbitMqChannelManager,
    queueManager: RabbitMqQueueManager,
    private readonly recordEventService: RecordEventService,
  ) {
    super(channelManager, queueManager);
  }

  protected handleMessage(message: EventMessage): Promise<void> {
    return this.recordEventService.execute(message);
  }
}
