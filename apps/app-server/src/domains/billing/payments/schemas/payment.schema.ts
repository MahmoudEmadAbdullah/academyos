import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import {
  BillingGatewayKey,
  PaymentMethod,
  PaymentPurpose,
  PaymentSource,
  PaymentStatus,
  SubscriptionPeriod,
} from '@academyos/enums';

export type PaymentDocument = Payment & Document;

export class PaymentIntent {
  platform: Types.ObjectId;
  plan: string;
  period: SubscriptionPeriod;
  subscription: Types.ObjectId | null;
  promo: { code: string; discountMinor: number } | null;
}

export class PaymentPack {
  platform: Types.ObjectId;
  key: string;
  entitlement: string;
  name: { ar: string; en: string };
  amount: number;
}

@Schema({ timestamps: true })
export class Payment {
  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  user: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Platform', default: null })
  platform: Types.ObjectId | null;

  @Prop({ type: String, enum: Object.values(PaymentSource), required: true })
  source: PaymentSource;

  @Prop({ type: String, enum: Object.values(PaymentPurpose), required: true })
  purpose: PaymentPurpose;

  @Prop({ type: Object, default: null })
  intent: PaymentIntent | null;

  @Prop({ type: Object, default: null })
  pack: PaymentPack | null;

  @Prop({ type: String, enum: Object.values(PaymentStatus), required: true })
  status: PaymentStatus;

  @Prop({ type: Number, required: true, min: 0 })
  amountMinor: number;

  @Prop({ type: Number, default: 0, min: 0 })
  feeMinor: number;

  @Prop({ type: Number, required: true, min: 0 })
  totalMinor: number;

  @Prop({ type: String, default: 'EGP' })
  currency: string;

  @Prop({ type: String, enum: [...Object.values(PaymentMethod), null], default: null })
  method: PaymentMethod | null;

  @Prop({ type: String, enum: [...Object.values(BillingGatewayKey), null], default: null })
  provider: BillingGatewayKey | null;

  @Prop({ type: String, default: null })
  providerRef: string | null;

  @Prop({ type: String, default: null })
  providerTransactionId: string | null;

  @Prop({ type: String, default: null })
  checkoutUrl: string | null;

  @Prop({ type: Date, default: null })
  expiresAt: Date | null;

  @Prop({ type: String, default: null })
  returnPath: string | null;

  @Prop({ type: String, default: null })
  appReturnUrl: string | null;

  @Prop({ type: Date, default: null })
  checkedAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'TopUpRequest', default: null })
  topUpRequest: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  actor: Types.ObjectId | null;

  @Prop({ type: String, default: null })
  reason: string | null;

  @Prop({ type: Date, default: null })
  paidAt: Date | null;

  @Prop({ type: String, default: null })
  failureReason: string | null;

  @Prop({ type: Date, default: null })
  fulfillmentClaimedAt: Date | null;

  @Prop({ type: Date, default: null })
  fulfilledAt: Date | null;

  @Prop({ type: String, default: null })
  fulfillmentError: string | null;

  @Prop({ type: Types.ObjectId, ref: 'WalletTransaction', default: null })
  walletTransaction: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Subscription', default: null })
  subscription: Types.ObjectId | null;

  @Prop({ type: Number, default: 0, min: 0 })
  refundedMinor: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);

PaymentSchema.index({ user: 1, createdAt: -1 });
PaymentSchema.index({ createdAt: -1 });
PaymentSchema.index({ status: 1, createdAt: 1 });
PaymentSchema.index(
  { provider: 1, providerTransactionId: 1 },
  { unique: true, partialFilterExpression: { providerTransactionId: { $type: 'string' } } },
);
PaymentSchema.index({ topUpRequest: 1 }, { unique: true, partialFilterExpression: { topUpRequest: { $type: 'objectId' } } });
