import { Injectable } from '@nestjs/common';
import { QUEUES } from '../../queues.constants';
import { BaseConsumer } from '../base.consumer';
import { RabbitMqChannelManager } from '../../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../../services/rabbitmq.queue.manager';
import { NotificationMessage } from 'src/domains/notifications/dispatch/notification.message';
import { DispatchNotificationService } from 'src/domains/notifications/dispatch/services';

@Injectable()
export class DispatchNotificationConsumer extends BaseConsumer<NotificationMessage> {
  protected queueName = QUEUES.NOTIFICATIONS_DISPATCH;
  protected deadLetterQueueName = `${QUEUES.NOTIFICATIONS_DISPATCH}-dead-letter`;
  protected prefetchCount = 10;

  constructor(
    channelManager: RabbitMqChannelManager,
    queueManager: RabbitMqQueueManager,
    private readonly dispatchNotificationService: DispatchNotificationService,
  ) {
    super(channelManager, queueManager);
  }

  protected async handleMessage(message: NotificationMessage): Promise<void> {
    await this.dispatchNotificationService.execute(message);
  }
}
