import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import {
  AFFILIATE_PAYOUT_METHODS,
  AFFILIATE_STATUSES,
  AffiliatePayoutMethod,
  AffiliateStatus,
} from '@academyos/constants';

export type AffiliateDocument = HydratedDocument<Affiliate>;

@Schema({ _id: false })
export class AffiliatePayoutTarget {
  @Prop({ type: String, enum: AFFILIATE_PAYOUT_METHODS, required: true })
  method: AffiliatePayoutMethod;

  @Prop({ type: String, required: true })
  holderName: string;

  @Prop({ type: String, required: true })
  phone: string;
}
export const AffiliatePayoutTargetSchema =SchemaFactory.createForClass(AffiliatePayoutTarget);

@Schema({ timestamps: true, collection: 'affiliates' })
export class Affiliate {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
  user: Types.ObjectId;

  @Prop({ type: String, enum: AFFILIATE_STATUSES, default: 'active' })
  status: AffiliateStatus;

  @Prop({ type: Number, required: true })
  rateBps: number;

  @Prop({ type: Number, default: null })
  holdDays: number | null;

  @Prop({ type: Number, default: null })
  minPayoutMinor: number | null;

  @Prop({ type: Date, required: true })
  termsAcceptedAt: Date;

  @Prop({ type: String, default: null })
  statusReason: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  statusBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  statusAt: Date | null;

  @Prop({ type: AffiliatePayoutTargetSchema, default: null })
  payoutTarget: AffiliatePayoutTarget | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AffiliateSchema = SchemaFactory.createForClass(Affiliate);
AffiliateSchema.index({ status: 1, createdAt: -1 });
