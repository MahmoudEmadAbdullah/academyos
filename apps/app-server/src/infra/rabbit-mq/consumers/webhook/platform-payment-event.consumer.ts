import { Injectable } from '@nestjs/common';
import { QUEUES } from '../../queues.constants';
import { BaseConsumer } from '../base.consumer';
import { RabbitMqChannelManager } from '../../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../../services/rabbitmq.queue.manager';
import { PlatformPaymentEventMessage } from 'src/domains/webhook/platform-payments/dto/platform-payment-event.message';
import { ProcessPaymentWebhookService } from 'src/domains/webhook/platform-payments/services';

@Injectable()
export class PlatformPaymentEventConsumer extends BaseConsumer<PlatformPaymentEventMessage> {
  protected queueName = QUEUES.PAYMENT_GATEWAY_EVENT;
  protected deadLetterQueueName = `${QUEUES.PAYMENT_GATEWAY_EVENT}-dead-letter`;

  constructor(
    channelManager: RabbitMqChannelManager,
    queueManager: RabbitMqQueueManager,
    private readonly processPaymentWebhookService: ProcessPaymentWebhookService,
  ) {
    super(channelManager, queueManager);
  }

  protected handleMessage(message: PlatformPaymentEventMessage): Promise<void> {
    return this.processPaymentWebhookService.execute(message);
  }
}
