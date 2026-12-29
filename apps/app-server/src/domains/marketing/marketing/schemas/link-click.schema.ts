import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { MARKETING_CLICK_TTL_DAYS } from 'src/shared/constants';

export type LinkClickDocument = HydratedDocument<LinkClick>;

@Schema({ collection: 'marketing_link_clicks' })
export class LinkClick {
  @Prop({ type: Types.ObjectId, ref: 'CampaignLink', required: true })
  link: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'MarketingCampaign', required: true })
  campaign: Types.ObjectId;

  @Prop({ type: Date, required: true })
  at: Date;

  @Prop({ type: String, required: true })
  visitor: string;

  @Prop({ type: Boolean, default: false })
  firstForVisitor: boolean;

  @Prop({ type: String, default: null })
  ipHash: string | null;

  @Prop({ type: String, default: null })
  country: string | null;

  @Prop({ type: String, default: 'desktop' })
  device: string;

  @Prop({ type: String, default: null })
  os: string | null;

  @Prop({ type: String, default: null })
  inApp: string | null;

  @Prop({ type: String, default: null })
  referrerHost: string | null;

  @Prop({ type: Boolean, default: false })
  bot: boolean;

  @Prop({ type: String, default: null })
  botName: string | null;

  @Prop({ type: Object, default: {} })
  adIds: Record<string, string>;
}

export const LinkClickSchema = SchemaFactory.createForClass(LinkClick);
LinkClickSchema.index({ link: 1, at: -1 });
LinkClickSchema.index({ campaign: 1, at: -1 });
LinkClickSchema.index({ link: 1, visitor: 1 });
LinkClickSchema.index({ ipHash: 1, at: -1 });
LinkClickSchema.index({ at: 1 }, { expireAfterSeconds: MARKETING_CLICK_TTL_DAYS * 24 * 60 * 60 });
