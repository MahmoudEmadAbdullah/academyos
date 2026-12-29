import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { PAYMENT_FULFILLMENT_ALERT_MS } from 'src/shared/constants';
import { Payment, PaymentDocument } from '../schemas/payment.schema';
import { PaymentPurpose, PaymentSource, PaymentStatus } from '@academyos/enums';

export interface AdminPaymentsFilter {
  source?: PaymentSource | null;
  purpose?: PaymentPurpose | null;
  status?: PaymentStatus | null;
  attention?: boolean | null;
  user?: string | null;
  platform?: string | null;
}

export interface PaymentsPage {
  data: PaymentDocument[];
  total: number;
  paidMinor: number;
  feesMinor: number;
}

export const attentionFilter = (now = new Date()): FilterQuery<PaymentDocument> => ({
  status: PaymentStatus.PAID,
  $or: [
    { fulfillmentError: { $type: 'string' } },
    { fulfilledAt: null, paidAt: { $lt: new Date(now.getTime() - PAYMENT_FULFILLMENT_ALERT_MS) } },
  ],
});

@Injectable()
export class FindPaymentsService {
  constructor(@InjectModel(Payment.name) private readonly model: Model<PaymentDocument>) {}

  async mine(userId: string, page: number, limit: number): Promise<{ data: PaymentDocument[]; total: number }> {
    const filter: FilterQuery<PaymentDocument> = {
      user: new Types.ObjectId(userId),
      $or: [{ status: { $ne: PaymentStatus.CANCELLED }, source: { $ne: PaymentSource.GATEWAY } }, { source: PaymentSource.GATEWAY, status: { $nin: [PaymentStatus.CANCELLED, PaymentStatus.EXPIRED] } }],
    };
    const safeLimit = Math.min(Math.max(limit, 1), 50);
    const [data, total] = await Promise.all([
      this.model.find(filter).sort({ createdAt: -1 }).skip((Math.max(page, 1) - 1) * safeLimit).limit(safeLimit).exec(),
      this.model.countDocuments(filter),
    ]);
    return { data, total };
  }

  mineById(userId: string, paymentId: string): Promise<PaymentDocument | null> {
    if (!Types.ObjectId.isValid(paymentId)) return Promise.resolve(null);
    return this.model.findOne({ _id: new Types.ObjectId(paymentId), user: new Types.ObjectId(userId) }).exec();
  }

  byId(paymentId: string): Promise<PaymentDocument | null> {
    if (!Types.ObjectId.isValid(paymentId)) return Promise.resolve(null);
    return this.model.findById(paymentId).select('returnPath').exec();
  }

  async all(filter: AdminPaymentsFilter, page: number, limit: number): Promise<PaymentsPage> {
    const query: FilterQuery<PaymentDocument> = {};
    if (filter.source) query.source = filter.source;
    if (filter.purpose) query.purpose = filter.purpose;
    if (filter.status) query.status = filter.status;
    if (filter.user && Types.ObjectId.isValid(filter.user)) query.user = new Types.ObjectId(filter.user);
    if (filter.platform && Types.ObjectId.isValid(filter.platform)) query.platform = new Types.ObjectId(filter.platform);
    if (filter.attention) Object.assign(query, attentionFilter());

    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const [data, total, sums] = await Promise.all([
      this.model.find(query).sort({ createdAt: -1 }).skip((Math.max(page, 1) - 1) * safeLimit).limit(safeLimit).exec(),
      this.model.countDocuments(query),
      this.model.aggregate<{ paidMinor: number; feesMinor: number }>([
        { $match: { ...query, status: PaymentStatus.PAID } },
        { $group: { _id: null, paidMinor: { $sum: '$amountMinor' }, feesMinor: { $sum: '$feeMinor' } } },
      ]),
    ]);
    return { data, total, paidMinor: sums[0]?.paidMinor ?? 0, feesMinor: sums[0]?.feesMinor ?? 0 };
  }

  countAttention(): Promise<number> {
    return this.model.countDocuments(attentionFilter());
  }
}
