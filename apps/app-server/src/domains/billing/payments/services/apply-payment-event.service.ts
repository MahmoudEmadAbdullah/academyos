import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BillingGatewayEvent } from '../gateways/billing-gateway.types';
import { Payment, PaymentDocument } from '../schemas/payment.schema';
import { PAYABLE_STATUSES, decidePaymentEvent } from '../utils/payment-event.util';
import { FulfillGatewayPaymentService, FulfillResult } from './fulfill-gateway-payment.service';
import { PaymentEventOutcome, PaymentSource, PaymentStatus } from '@academyos/enums';

export interface ApplyPaymentEventResult {
  outcome: PaymentEventOutcome;
  payment: PaymentDocument | null;
  fulfilled: FulfillResult | null;
}

@Injectable()
export class ApplyPaymentEventService {
  private readonly logger = new Logger(ApplyPaymentEventService.name);

  constructor(
    @InjectModel(Payment.name) private readonly model: Model<PaymentDocument>,
    private readonly fulfillGatewayPaymentService: FulfillGatewayPaymentService,
  ) {}

  async execute(provider: string, event: BillingGatewayEvent): Promise<ApplyPaymentEventResult> {
    const payment =
      event.paymentId && Types.ObjectId.isValid(event.paymentId)
        ? await this.model.findOne({ _id: new Types.ObjectId(event.paymentId), source: PaymentSource.GATEWAY, provider })
        : null;
    if (!payment) {
      this.logger.warn(`${provider} event for unknown payment ${event.paymentId ?? '—'} · txn ${event.providerTransactionId}`);
      return { outcome: PaymentEventOutcome.UNKNOWN_PAYMENT, payment: null, fulfilled: null };
    }

    const decision = decidePaymentEvent(payment, event);

    if (decision.action === 'none') {
      if (decision.outcome === PaymentEventOutcome.AMOUNT_MISMATCH) {
        this.logger.error(
          `⚠️ amount mismatch · payment=${String(payment._id)} expected ${payment.totalMinor} ${payment.currency} got ${event.totalMinor} ${event.currency}`,
        );
      }
      return { outcome: decision.outcome, payment, fulfilled: null };
    }

    if (decision.action === 'mark_failed') {
      const failed = await this.model.findOneAndUpdate(
        { _id: payment._id, status: PaymentStatus.PENDING },
        { $set: { status: PaymentStatus.FAILED, failureReason: event.message ?? 'لم تتمّ عملية الدفع', method: event.method } },
        { new: true },
      );
      return { outcome: failed ? PaymentEventOutcome.APPLIED : PaymentEventOutcome.DUPLICATE, payment: failed ?? payment, fulfilled: null };
    }

    let paid: PaymentDocument | null;
    try {
      paid = await this.model.findOneAndUpdate(
        { _id: payment._id, status: { $in: PAYABLE_STATUSES } },
        {
          $set: {
            status: PaymentStatus.PAID,
            paidAt: new Date(),
            providerTransactionId: event.providerTransactionId,
            method: event.method,
            failureReason: null,
          },
        },
        { new: true },
      );
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      this.logger.error(`⚠️ ${provider} txn ${event.providerTransactionId} already settles another payment`);
      return { outcome: PaymentEventOutcome.DUPLICATE, payment, fulfilled: null };
    }
    if (!paid) return { outcome: PaymentEventOutcome.DUPLICATE, payment, fulfilled: null };

    const fulfilled = await this.fulfillGatewayPaymentService.execute(paid._id as Types.ObjectId);
    return { outcome: PaymentEventOutcome.APPLIED, payment: fulfilled?.payment ?? paid, fulfilled };
  }
}
