import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PAYMENT_REASON_MAX, TOPUP_MAX_MINOR } from 'src/shared/constants';
import { GrantSubscriptionService } from '../../subscriptions/services/grant-subscription.service';
import { SubscriptionDocument } from '../../subscriptions/schemas/subscription.schema';
import { Payment, PaymentDocument } from '../schemas/payment.schema';
import {
  PaymentMethod,
  PaymentPurpose,
  PaymentSource,
  PaymentStatus,
  SubscriptionPeriod,
} from '@academyos/enums';

export interface RecordAdminPaymentInput {
  platformId: string;
  payerId: string | null;
  planKey: string;
  period: SubscriptionPeriod;
  adminId: string;
  method: PaymentMethod;
  amountMinor?: number | null;
  reason: string;
}

@Injectable()
export class RecordAdminPaymentService {
  constructor(
    @InjectModel(Payment.name) private readonly model: Model<PaymentDocument>,
    private readonly grantSubscriptionService: GrantSubscriptionService,
  ) {}

  async execute(input: RecordAdminPaymentInput): Promise<{ payment: PaymentDocument; subscription: SubscriptionDocument }> {
    const reason = input.reason?.trim() ?? '';
    if (!reason) throw new BadRequestException('يُرجى كتابة سبب التفعيل');
    if (reason.length > PAYMENT_REASON_MAX) throw new BadRequestException(`السبب أطول من ${PAYMENT_REASON_MAX} حرف`);

    let amountMinor: number;
    if (input.method === PaymentMethod.COMPLIMENTARY) {
      amountMinor = 0;
    } else if (input.method === PaymentMethod.OFFLINE) {
      amountMinor = input.amountMinor ?? 0;
      if (!Number.isInteger(amountMinor) || amountMinor < 1 || amountMinor > TOPUP_MAX_MINOR) {
        throw new BadRequestException('يُرجى إدخال المبلغ المستلَم');
      }
    } else {
      throw new BadRequestException('طريقة التفعيل غير صحيحة');
    }

    const subscriptionId = new Types.ObjectId();
    const now = new Date();
    const payment = await this.model.create({
      user: input.payerId ? new Types.ObjectId(input.payerId) : null,
      platform: new Types.ObjectId(input.platformId),
      source: PaymentSource.ADMIN,
      purpose: PaymentPurpose.SUBSCRIPTION,
      intent: { platform: new Types.ObjectId(input.platformId), plan: input.planKey, period: input.period, subscription: subscriptionId, promo: null },
      status: PaymentStatus.PAID,
      amountMinor,
      feeMinor: 0,
      totalMinor: amountMinor,
      method: input.method,
      actor: new Types.ObjectId(input.adminId),
      reason,
      paidAt: now,
      fulfillmentClaimedAt: now,
    });

    try {
      const subscription = await this.grantSubscriptionService.execute({
        platformId: input.platformId,
        planKey: input.planKey,
        period: input.period,
        adminId: input.adminId,
        payerId: input.payerId,
        paymentId: String(payment._id),
        subscriptionId: String(subscriptionId),
      });
      payment.subscription = subscription._id as Types.ObjectId;
      payment.fulfilledAt = new Date();
      await payment.save();
      return { payment, subscription };
    } catch (error) {
      payment.status = PaymentStatus.CANCELLED;
      payment.failureReason = (error as Error).message.slice(0, 300);
      await payment.save().catch(() => undefined);
      throw error;
    }
  }
}
