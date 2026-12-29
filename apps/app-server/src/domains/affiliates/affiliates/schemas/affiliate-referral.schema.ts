import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { AFFILIATE_REFERRAL_VIA, type AffiliateReferralVia } from 'src/shared/constants';
import {
  AFFILIATE_REFERRAL_FLAGS,
  AFFILIATE_REFERRAL_REVIEWS,
  AffiliateReferralFlag,
  AffiliateReferralReview,
} from '@academyos/constants';

export type AffiliateReferralDocument = HydratedDocument<AffiliateReferral>;

@Schema({ _id: false })
export class AffiliateReferralTerms {
  @Prop({ type: Number, required: true })
  rateBps: number;

  @Prop({ type: Number, required: true })
  holdDays: number;
}
const AffiliateReferralTermsSchema = SchemaFactory.createForClass(AffiliateReferralTerms);

@Schema({ timestamps: true, collection: 'affiliate_referrals' })
export class AffiliateReferral {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
  referred: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Affiliate', required: true })
  affiliate: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'AffiliateCode', required: true })
  code: Types.ObjectId;

  @Prop({ type: String, enum: AFFILIATE_REFERRAL_VIA, required: true })
  via: AffiliateReferralVia;

  @Prop({ type: AffiliateReferralTermsSchema, required: true })
  terms: AffiliateReferralTerms;

  @Prop({ type: String, enum: AFFILIATE_REFERRAL_REVIEWS, default: 'clear' })
  review: AffiliateReferralReview;

  @Prop({ type: [String], enum: AFFILIATE_REFERRAL_FLAGS, default: [] })
  flags: AffiliateReferralFlag[];

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  reviewedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  reviewedAt: Date | null;

  @Prop({ type: Types.ObjectId, default: null })
  rewardedCharge: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  convertedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AffiliateReferralSchema = SchemaFactory.createForClass(AffiliateReferral);
AffiliateReferralSchema.index({ affiliate: 1, createdAt: -1 });
AffiliateReferralSchema.index({ code: 1, createdAt: -1 });
AffiliateReferralSchema.index({ review: 1, createdAt: -1 });
