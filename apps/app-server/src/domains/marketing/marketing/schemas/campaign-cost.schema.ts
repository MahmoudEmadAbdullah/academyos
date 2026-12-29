import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CampaignCostDocument = HydratedDocument<CampaignCost>;

@Schema({ timestamps: true, collection: 'marketing_costs' })
export class CampaignCost {
  @Prop({ type: Types.ObjectId, ref: 'MarketingCampaign', required: true })
  campaign: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'CampaignLink', default: null })
  link: Types.ObjectId | null;

  @Prop({ type: String, required: true })
  from: string;

  @Prop({ type: String, required: true })
  to: string;

  @Prop({ type: Number, required: true, min: 1 })
  amountMinor: number;

  @Prop({ type: Object, default: null })
  original: { amount: number; currency: string; rate: number } | null;

  @Prop({ type: String, default: null })
  note: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  @Prop({ type: Date, default: null })
  voidedAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  voidedBy: Types.ObjectId | null;

  createdAt?: Date;
}

export const CampaignCostSchema = SchemaFactory.createForClass(CampaignCost);
CampaignCostSchema.index({ campaign: 1, from: 1 });
CampaignCostSchema.index({ link: 1 });
