import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { AFFILIATE_CLICK_TTL_DAYS } from 'src/shared/constants';

export type AffiliateClickDocument = HydratedDocument<AffiliateClick>;

@Schema({ collection: 'affiliate_clicks' })
export class AffiliateClick {
  @Prop({ type: Types.ObjectId, ref: 'AffiliateCode', required: true })
  code: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Affiliate', required: true })
  affiliate: Types.ObjectId;

  @Prop({ type: String, required: true })
  day: string;

  @Prop({ type: String, required: true })
  ipHash: string;

  @Prop({ type: Date, default: () => new Date() })
  createdAt: Date;
}

export const AffiliateClickSchema = SchemaFactory.createForClass(AffiliateClick);
AffiliateClickSchema.index({ code: 1, day: 1, ipHash: 1 }, { unique: true });
AffiliateClickSchema.index({ affiliate: 1, createdAt: -1 });
AffiliateClickSchema.index({ ipHash: 1, day: 1 });
AffiliateClickSchema.index({ createdAt: 1 }, { expireAfterSeconds: AFFILIATE_CLICK_TTL_DAYS * 24 * 60 * 60 });
