import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import {
  AFFILIATE_COMMISSION_KINDS,
  AFFILIATE_REVERSE_REASONS,
  AffiliateCommissionKind,
  AffiliateReverseReason,
} from '@academyos/constants';

export type AffiliateCommissionDocument = HydratedDocument<AffiliateCommission>;

@Schema({ timestamps: true, collection: 'affiliate_commissions' })
export class AffiliateCommission {
  @Prop({ type: Types.ObjectId, ref: 'Affiliate', required: true })
  affiliate: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'AffiliateReferral', required: true })
  referral: Types.ObjectId;

  @Prop({ type: String, required: true, unique: true })
  key: string;

  @Prop({ type: String, enum: AFFILIATE_COMMISSION_KINDS, default: 'earned' })
  kind: AffiliateCommissionKind;

  @Prop({ type: Types.ObjectId, default: null })
  charge: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, default: null })
  subscription: Types.ObjectId | null;

  @Prop({ type: Number, default: 0 })
  chargeMinor: number;

  @Prop({ type: Number, default: 0 })
  baseMinor: number;

  @Prop({ type: Number, default: 0 })
  rateBps: number;

  @Prop({ type: Number, required: true })
  amountMinor: number;

  @Prop({ type: Date, required: true })
  holdUntil: Date;

  @Prop({ type: Boolean, default: false })
  blocked: boolean;

  @Prop({ type: Date, default: null })
  reversedAt: Date | null;

  @Prop({ type: String, enum: [...AFFILIATE_REVERSE_REASONS, null], default: null })
  reverseReason: AffiliateReverseReason | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  reversedBy: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'AffiliatePayout', default: null })
  payout: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  paidOutAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AffiliateCommissionSchema = SchemaFactory.createForClass(AffiliateCommission);
AffiliateCommissionSchema.index({ affiliate: 1, createdAt: -1 });
AffiliateCommissionSchema.index({ affiliate: 1, payout: 1, reversedAt: 1 });
AffiliateCommissionSchema.index({ referral: 1 });
AffiliateCommissionSchema.index({ subscription: 1 });
AffiliateCommissionSchema.index({ payout: 1 });
