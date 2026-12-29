import { Injectable } from '@nestjs/common';
import { QUEUES } from '../../queues.constants';
import { BaseConsumer } from '../base.consumer';
import { RabbitMqChannelManager } from '../../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../../services/rabbitmq.queue.manager';
import { BillingPaymentEventMessage } from 'src/domains/webhook/billing-payments/dto/billing-payment-event.message';
import { ProcessBillingPaymentEventService } from 'src/domains/webhook/billing-payments/services';

@Injectable()
export class BillingPaymentEventConsumer extends BaseConsumer<BillingPaymentEventMessage> {
  protected queueName = QUEUES.BILLING_PAYMENT_EVENT;
  protected deadLetterQueueName = `${QUEUES.BILLING_PAYMENT_EVENT}-dead-letter`;

  constructor(
    channelManager: RabbitMqChannelManager,
    queueManager: RabbitMqQueueManager,
    private readonly processBillingPaymentEventService: ProcessBillingPaymentEventService,
  ) {
    super(channelManager, queueManager);
  }

  protected async handleMessage(message: BillingPaymentEventMessage): Promise<void> {
    await this.processBillingPaymentEventService.execute(message);
  }
}
