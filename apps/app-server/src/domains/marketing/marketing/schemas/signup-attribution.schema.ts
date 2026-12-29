import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { MARKETING_PAGE_KINDS } from 'src/shared/constants';
import { MarketingTag, MarketingTagSchema } from './history.schema';
import { CUSTOMER_SEGMENTS, HEARD_FROM_OPTIONS, STUDENT_BANDS } from '@academyos/constants';

export type SignupAttributionDocument = HydratedDocument<SignupAttribution>;

@Schema({ _id: false })
export class AttributionPageRef {
  @Prop({ type: String, enum: MARKETING_PAGE_KINDS, required: true })
  kind: string;

  @Prop({ type: String, required: true })
  slug: string;

  @Prop({ type: String, default: null })
  cta: string | null;
}
const AttributionPageRefSchema = SchemaFactory.createForClass(AttributionPageRef);

@Schema({ _id: false })
export class RawTags {
  @Prop({ type: MarketingTagSchema, default: null })
  last: MarketingTag | null;

  @Prop({ type: MarketingTagSchema, default: null })
  first: MarketingTag | null;
}
const RawTagsSchema = SchemaFactory.createForClass(RawTags);

@Schema({ timestamps: true, collection: 'marketing_signup_attributions' })
export class SignupAttribution {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
  user: Types.ObjectId;

  @Prop({ type: Date, required: true })
  registeredAt: Date;

  @Prop({ type: String, required: true })
  method: string;

  @Prop({ type: String, default: 'unknown' })
  client: string;

  @Prop({ type: MarketingTagSchema, default: null })
  last: MarketingTag | null;

  @Prop({ type: MarketingTagSchema, default: null })
  first: MarketingTag | null;

  @Prop({ type: RawTagsSchema, default: () => ({ last: null, first: null }) })
  raw: RawTags;

  @Prop({ type: Types.ObjectId, ref: 'MarketingCampaign', default: null })
  campaign: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'MarketingCampaign', default: null })
  firstCampaign: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'CampaignLink', default: null })
  link: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'LinkClick', default: null })
  click: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'MarketingItem', default: null })
  content: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'MarketingItem', default: null })
  audience: Types.ObjectId | null;

  @Prop({ type: String, default: null })
  landing: string | null;

  @Prop({ type: AttributionPageRefSchema, default: null })
  page: AttributionPageRef | null;

  @Prop({ type: String, default: null })
  referrerHost: string | null;

  @Prop({ type: Object, default: {} })
  adIds: Record<string, string>;

  @Prop({ type: String, enum: [...HEARD_FROM_OPTIONS, null], default: null })
  heardFrom: string | null;

  @Prop({ type: String, enum: [...CUSTOMER_SEGMENTS, null], default: null })
  segment: string | null;

  @Prop({ type: String, enum: [...STUDENT_BANDS, null], default: null })
  students: string | null;

  @Prop({ type: String, default: null })
  subject: string | null;

  @Prop({ type: String, default: null })
  referral: string | null;

  @Prop({ type: Boolean, default: false })
  internal: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const SignupAttributionSchema = SchemaFactory.createForClass(SignupAttribution);
SignupAttributionSchema.index({ registeredAt: -1 });
SignupAttributionSchema.index({ campaign: 1, registeredAt: -1 });
SignupAttributionSchema.index({ firstCampaign: 1, registeredAt: -1 });
SignupAttributionSchema.index({ link: 1, registeredAt: -1 });
SignupAttributionSchema.index({ 'last.source': 1, registeredAt: -1 });
