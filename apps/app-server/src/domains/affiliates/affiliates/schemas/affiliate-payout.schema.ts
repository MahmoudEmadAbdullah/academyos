import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { AffiliatePayoutTarget, AffiliatePayoutTargetSchema } from './affiliate.schema';
import {
  AFFILIATE_PAYOUT_KINDS,
  AFFILIATE_PAYOUT_STATUSES,
  AffiliatePayoutKind,
  AffiliatePayoutStatus,
} from '@academyos/constants';

export type AffiliatePayoutDocument = HydratedDocument<AffiliatePayout>;

@Schema({ timestamps: true, collection: 'affiliate_payouts' })
export class AffiliatePayout {
  @Prop({ type: Types.ObjectId, ref: 'Affiliate', required: true })
  affiliate: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: String, enum: AFFILIATE_PAYOUT_KINDS, required: true })
  kind: AffiliatePayoutKind;

  @Prop({ type: String, enum: AFFILIATE_PAYOUT_STATUSES, default: 'requested' })
  status: AffiliatePayoutStatus;

  @Prop({ type: Number, default: 0 })
  amountMinor: number;

  @Prop({ type: AffiliatePayoutTargetSchema, default: null })
  target: AffiliatePayoutTarget | null;

  @Prop({ type: String, default: null })
  reference: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  paidBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  paidAt: Date | null;

  @Prop({ type: String, default: null })
  rejectReason: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  rejectedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  rejectedAt: Date | null;

  @Prop({ type: Types.ObjectId, default: null })
  walletTransaction: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AffiliatePayoutSchema = SchemaFactory.createForClass(AffiliatePayout);
AffiliatePayoutSchema.index({ affiliate: 1 }, { unique: true, partialFilterExpression: { status: 'requested' } });
AffiliatePayoutSchema.index({ affiliate: 1, createdAt: -1 });
AffiliatePayoutSchema.index({ status: 1, createdAt: 1 });
