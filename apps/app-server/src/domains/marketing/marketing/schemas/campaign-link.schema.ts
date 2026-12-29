import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { MARKETING_MEDIUMS, MARKETING_SOURCES } from 'src/shared/constants';
import { MarketingChange, MarketingChangeSchema } from './history.schema';
import { MARKETING_LINK_STATUSES, MarketingLinkStatus } from '@academyos/constants';

export type CampaignLinkDocument = HydratedDocument<CampaignLink>;

@Schema({ timestamps: true, collection: 'marketing_links' })
export class CampaignLink {
  @Prop({ type: String, required: true, unique: true })
  slug: string;

  @Prop({ type: String, default: null })
  title: string | null;

  @Prop({ type: Types.ObjectId, ref: 'MarketingCampaign', required: true })
  campaign: Types.ObjectId;

  @Prop({ type: String, enum: MARKETING_SOURCES, required: true })
  source: string;

  @Prop({ type: String, enum: MARKETING_MEDIUMS, required: true })
  medium: string;

  @Prop({ type: Types.ObjectId, ref: 'MarketingItem', default: null })
  content: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'MarketingItem', default: null })
  audience: Types.ObjectId | null;

  @Prop({ type: String, required: true })
  destination: string;

  @Prop({ type: String, enum: MARKETING_LINK_STATUSES, default: 'active' })
  status: MarketingLinkStatus;

  @Prop({ type: Date, default: null })
  expiresAt: Date | null;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ type: String, default: null })
  note: string | null;

  @Prop({ type: [MarketingChangeSchema], default: [] })
  history: MarketingChange[];

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CampaignLinkSchema = SchemaFactory.createForClass(CampaignLink);
CampaignLinkSchema.index({ campaign: 1, createdAt: -1 });
CampaignLinkSchema.index({ status: 1, createdAt: -1 });
