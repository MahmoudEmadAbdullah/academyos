import { Injectable, Logger } from '@nestjs/common';
import { BillingGatewayEvent } from 'src/domains/billing/payments/gateways/billing-gateway.types';
import { ApplyPaymentEventService, RecordPaymentEventService } from 'src/domains/billing/payments/services';
import { BillingPaymentEventMessage } from '../dto/billing-payment-event.message';
import { AnnouncePaymentService } from './announce-payment.service';
import { PaymentEventOutcome } from '@academyos/enums';

@Injectable()
export class ProcessBillingPaymentEventService {
  private readonly logger = new Logger(ProcessBillingPaymentEventService.name);

  constructor(
    private readonly recordPaymentEventService: RecordPaymentEventService,
    private readonly applyPaymentEventService: ApplyPaymentEventService,
    private readonly announcePaymentService: AnnouncePaymentService,
  ) {}

  async execute({ eventId }: BillingPaymentEventMessage): Promise<PaymentEventOutcome | null> {
    const row = await this.recordPaymentEventService.findById(eventId);
    if (!row || !row.verified || row.outcome) return row?.outcome ?? null;

    const event: BillingGatewayEvent = {
      paymentId: row.payment ? String(row.payment) : null,
      providerTransactionId: row.providerTransactionId ?? '',
      status: (row.status as BillingGatewayEvent['status']) ?? 'pending',
      totalMinor: row.totalMinor ?? NaN,
      currency: row.currency ?? '',
      method: row.method,
      message: row.message,
      raw: row.raw,
    };

    const result = await this.applyPaymentEventService.execute(row.provider, event);
    await this.recordPaymentEventService.settle(String(row._id), result.outcome);
    if (result.fulfilled) await this.announcePaymentService.execute(result.fulfilled);
    if (result.outcome !== PaymentEventOutcome.APPLIED) {
      this.logger.log(`billing event ${eventId} · ${result.outcome}`);
    }
    return result.outcome;
  }
}
