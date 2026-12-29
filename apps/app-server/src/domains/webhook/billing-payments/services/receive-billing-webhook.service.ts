import { Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import { BillingGatewayRequest } from 'src/domains/billing/payments/gateways/billing-gateway.types';
import { findBillingGateway } from 'src/domains/billing/payments/gateways/billing-gateways';
import { RecordPaymentEventService } from 'src/domains/billing/payments/services';
import { BillingPaymentEventMessage } from '../dto/billing-payment-event.message';
import { ProcessBillingPaymentEventService } from './process-billing-payment-event.service';
import { PaymentEventChannel, PaymentEventOutcome } from '@academyos/enums';

@Injectable()
export class ReceiveBillingWebhookService {
  private readonly logger = new Logger(ReceiveBillingWebhookService.name);

  constructor(
    private readonly recordPaymentEventService: RecordPaymentEventService,
    private readonly processBillingPaymentEventService: ProcessBillingPaymentEventService,
    private readonly rabbitMqService: RabbitMqService,
  ) {}

  async execute(provider: string, request: BillingGatewayRequest, ip: string | null): Promise<void> {
    const gateway = findBillingGateway(provider);
    if (!gateway) throw new NotFoundException();

    if (!this.verify(gateway, request)) {
      this.logger.warn(`⚠️ billing webhook signature rejected · ${provider} · ip=${ip ?? '—'}`);
      await this.recordPaymentEventService.record({
        provider: gateway.key,
        channel: PaymentEventChannel.WEBHOOK,
        verified: false,
        event: null,
        raw: request.body,
        ip,
      });
      throw new UnauthorizedException();
    }

    const event = gateway.parseWebhook(request);
    const row = await this.recordPaymentEventService.record({
      provider: gateway.key,
      channel: PaymentEventChannel.WEBHOOK,
      verified: true,
      event,
      raw: request.body,
      ip,
    });
    if (!event) {
      await this.recordPaymentEventService.settle(String(row._id), PaymentEventOutcome.IGNORED);
      return;
    }

    const message: BillingPaymentEventMessage = { eventId: String(row._id) };
    if (!(await this.rabbitMqService.pushToQueue(QUEUES.BILLING_PAYMENT_EVENT, message, { useDLQ: true }))) {
      this.logger.error(`queue unavailable — handling billing event ${message.eventId} inline`);
      await this.processBillingPaymentEventService.execute(message);
    }
  }

  private verify(gateway: NonNullable<ReturnType<typeof findBillingGateway>>, request: BillingGatewayRequest): boolean {
    try {
      return gateway.configured() && gateway.verifyWebhook(request);
    } catch {
      return false;
    }
  }
}
