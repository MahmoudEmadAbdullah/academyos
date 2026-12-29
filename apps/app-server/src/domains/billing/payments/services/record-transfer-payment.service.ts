import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TopUpRequestDocument } from '../../top-ups/schemas/top-up-request.schema';
import { Payment, PaymentDocument } from '../schemas/payment.schema';
import {
  PaymentMethod,
  PaymentPurpose,
  PaymentSource,
  PaymentStatus,
  TopUpPurpose,
} from '@academyos/enums';

export interface RecordTransferPaymentInput {
  request: TopUpRequestDocument;
  approvedMinor: number;
  adminId: string;
  walletTransactionId: string | null;
  subscriptionId: string | null;
  subscribeError: string | null;
}

@Injectable()
export class RecordTransferPaymentService {
  private readonly logger = new Logger(RecordTransferPaymentService.name);

  constructor(@InjectModel(Payment.name) private readonly model: Model<PaymentDocument>) {}

  async execute(input: RecordTransferPaymentInput): Promise<void> {
    const { request } = input;
    const now = new Date();
    try {
      await this.model.create({
        user: request.user,
        platform: request.intent?.platform ?? null,
        source: PaymentSource.TRANSFER,
        purpose: request.purpose === TopUpPurpose.SUBSCRIPTION ? PaymentPurpose.SUBSCRIPTION : PaymentPurpose.WALLET,
        intent: request.intent
          ? {
              platform: request.intent.platform,
              plan: request.intent.plan,
              period: request.intent.period,
              subscription: input.subscriptionId ? new Types.ObjectId(input.subscriptionId) : null,
              promo: request.intent.promo ? { code: request.intent.promo.code, discountMinor: request.intent.promo.discountMinor } : null,
            }
          : null,
        status: PaymentStatus.PAID,
        amountMinor: input.approvedMinor,
        feeMinor: 0,
        totalMinor: input.approvedMinor,
        method: PaymentMethod.TRANSFER,
        topUpRequest: request._id,
        actor: new Types.ObjectId(input.adminId),
        paidAt: request.reviewedAt ?? now,
        fulfillmentClaimedAt: now,
        fulfilledAt: now,
        fulfillmentError: input.subscribeError,
        walletTransaction: input.walletTransactionId ? new Types.ObjectId(input.walletTransactionId) : null,
        subscription: input.subscriptionId ? new Types.ObjectId(input.subscriptionId) : null,
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return;
      this.logger.error(`⚠️ top-up ${String(request._id)} approved without a payment row · ${(error as Error).message}`);
    }
  }
}
