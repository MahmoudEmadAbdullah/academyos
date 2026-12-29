import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { EntitlementValues } from 'src/shared/constants';
import { SubscriptionPeriod, SubscriptionSource, SubscriptionStatus } from '@academyos/enums';

export type SubscriptionDocument = Subscription & Document;

export class PlanSnapshot {
  key: string;
  name: { ar: string; en: string };
  priceMinor: number;
  currency: Types.ObjectId | null;
}

@Schema({ timestamps: true })
export class Subscription {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  payer: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Plan', required: true })
  plan: Types.ObjectId;

  @Prop({ type: Object, required: true })
  planSnapshot: PlanSnapshot;

  @Prop({ type: Object, required: true })
  entitlements: EntitlementValues;

  @Prop({ type: String, enum: Object.values(SubscriptionStatus), required: true })
  status: SubscriptionStatus;

  @Prop({ type: String, enum: [...Object.values(SubscriptionPeriod), null], default: null })
  period: SubscriptionPeriod | null;

  @Prop({ type: Date, required: true })
  startsAt: Date;

  @Prop({ type: Date, required: true })
  endsAt: Date;

  @Prop({ type: String, enum: Object.values(SubscriptionSource), required: true })
  source: SubscriptionSource;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  grantedBy: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Subscription', default: null })
  replaces: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Payment', default: null })
  payment: Types.ObjectId | null;

  @Prop({ type: { code: String, discountMinor: Number }, _id: false, default: null })
  promo: { code: string; discountMinor: number } | null;

  @Prop({ default: true })
  autoRenew: boolean;

  @Prop({ type: { key: String, period: String }, _id: false, default: null })
  nextPlan: { key: string; period: SubscriptionPeriod } | null;

  @Prop({ type: [Number], default: [] })
  remindersSent: number[];

  @Prop({ type: Date, default: null })
  renewalAttemptedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const SubscriptionSchema = SchemaFactory.createForClass(Subscription);

SubscriptionSchema.index(
  { platform: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: [SubscriptionStatus.TRIALING, SubscriptionStatus.ACTIVE] } },
  },
);
SubscriptionSchema.index({ platform: 1, createdAt: -1 });
