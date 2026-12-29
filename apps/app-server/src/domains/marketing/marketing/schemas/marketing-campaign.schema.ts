import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { MarketingChange, MarketingChangeSchema } from './history.schema';
import { MARKETING_CAMPAIGN_STATUSES, MarketingCampaignStatus } from '@academyos/constants';

export type MarketingCampaignDocument = HydratedDocument<MarketingCampaign>;

@Schema({ timestamps: true, collection: 'marketing_campaigns' })
export class MarketingCampaign {
  @Prop({ type: String, required: true, unique: true })
  code: string;

  @Prop({ type: String, required: true, trim: true })
  name: string;

  @Prop({ type: String, default: null })
  goal: string | null;

  @Prop({ type: String, default: null })
  startsOn: string | null;

  @Prop({ type: String, default: null })
  endsOn: string | null;

  @Prop({ type: Number, default: null, min: 0 })
  budgetMinor: number | null;

  @Prop({ type: String, enum: MARKETING_CAMPAIGN_STATUSES, default: 'active' })
  status: MarketingCampaignStatus;

  @Prop({ type: [MarketingChangeSchema], default: [] })
  history: MarketingChange[];

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  createdAt?: Date;
  updatedAt?: Date;
}

export const MarketingCampaignSchema = SchemaFactory.createForClass(MarketingCampaign);
MarketingCampaignSchema.index({ status: 1, createdAt: -1 });
