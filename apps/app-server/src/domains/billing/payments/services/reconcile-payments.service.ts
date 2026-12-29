import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PAYMENT_FULFILLMENT_ALERT_MS, PAYMENT_RECONCILE_AFTER_MS } from 'src/shared/constants';
import { RedeemPromoCodeService } from '../../promo-codes/services/redeem-promo-code.service';
import { findBillingGateway } from '../gateways/billing-gateways';
import { Payment, PaymentDocument } from '../schemas/payment.schema';
import { ApplyPaymentEventResult, ApplyPaymentEventService } from './apply-payment-event.service';
import { FulfillGatewayPaymentService } from './fulfill-gateway-payment.service';
import { RecordPaymentEventService } from './record-payment-event.service';
import {
  PaymentEventChannel,
  PaymentEventOutcome,
  PaymentSource,
  PaymentStatus,
} from '@academyos/enums';

const BATCH = 50;

@Injectable()
export class ReconcilePaymentsService {
  private readonly logger = new Logger(ReconcilePaymentsService.name);

  constructor(
    @InjectModel(Payment.name) private readonly model: Model<PaymentDocument>,
    private readonly applyPaymentEventService: ApplyPaymentEventService,
    private readonly fulfillGatewayPaymentService: FulfillGatewayPaymentService,
    private readonly recordPaymentEventService: RecordPaymentEventService,
    private readonly redeemPromoCodeService: RedeemPromoCodeService,
  ) {}

  async execute(now = new Date()): Promise<{ applied: ApplyPaymentEventResult[]; expired: number }> {
    const applied: ApplyPaymentEventResult[] = [];
    let expired = 0;
    const staleBefore = new Date(now.getTime() - PAYMENT_RECONCILE_AFTER_MS);

    const pending = await this.model
      .find({
        source: PaymentSource.GATEWAY,
        status: PaymentStatus.PENDING,
        createdAt: { $lt: staleBefore },
        $or: [{ checkedAt: null }, { checkedAt: { $lt: staleBefore } }],
      })
      .sort({ createdAt: 1 })
      .limit(BATCH)
      .exec();

    for (const payment of pending) {
      const gateway = payment.provider ? findBillingGateway(payment.provider) : null;
      if (!gateway) continue;

      const event = await gateway.inquire(String(payment._id)).catch((error: Error) => {
        this.logger.warn(`inquiry failed · payment=${String(payment._id)} · ${error.message}`);
        return null;
      });

      if (event) {
        const row = await this.recordPaymentEventService.record({
          provider: gateway.key,
          channel: PaymentEventChannel.INQUIRY,
          verified: true,
          event: { ...event, paymentId: String(payment._id) },
        });
        const result = await this.applyPaymentEventService.execute(gateway.key, { ...event, paymentId: String(payment._id) });
        await this.recordPaymentEventService.settle(String(row._id), result.outcome);
        if (result.fulfilled) applied.push(result);
      }

      const lapsed = event?.status !== 'paid' && payment.expiresAt !== null && payment.expiresAt < now;
      const expiredNow = lapsed
        ? await this.model.findOneAndUpdate({ _id: payment._id, status: PaymentStatus.PENDING }, { $set: { status: PaymentStatus.EXPIRED, checkedAt: now } })
        : null;
      if (expiredNow) {
        expired += 1;
        if (expiredNow.intent?.promo && expiredNow.intent.subscription) {
          await this.redeemPromoCodeService.release(String(expiredNow.intent.subscription));
        }
      } else {
        await this.model.updateOne({ _id: payment._id }, { $set: { checkedAt: now } });
      }
    }

    const unclaimed = await this.model
      .find({ source: PaymentSource.GATEWAY, status: PaymentStatus.PAID, fulfillmentClaimedAt: null })
      .limit(BATCH)
      .select('_id')
      .exec();
    for (const row of unclaimed) {
      const fulfilled = await this.fulfillGatewayPaymentService.execute(row._id as Types.ObjectId);
      if (fulfilled) applied.push({ outcome: PaymentEventOutcome.APPLIED, payment: fulfilled.payment, fulfilled });
    }

    const stuck = await this.model.countDocuments({
      status: PaymentStatus.PAID,
      fulfilledAt: null,
      fulfillmentClaimedAt: { $lt: new Date(now.getTime() - PAYMENT_FULFILLMENT_ALERT_MS) },
    });
    if (stuck) this.logger.error(`⚠️ ${stuck} paid payment(s) stuck before fulfillment — check the admin payments list`);

    return { applied, expired };
  }
}
