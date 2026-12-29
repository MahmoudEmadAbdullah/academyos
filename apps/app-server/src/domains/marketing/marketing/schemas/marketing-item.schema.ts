import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { MarketingChange, MarketingChangeSchema } from './history.schema';
import {
  MARKETING_ITEM_STATUSES,
  MARKETING_SHELVES,
  MarketingItemStatus,
  MarketingShelf,
} from '@academyos/constants';

export type MarketingItemDocument = HydratedDocument<MarketingItem>;

@Schema({ timestamps: true, collection: 'marketing_items' })
export class MarketingItem {
  @Prop({ type: String, enum: MARKETING_SHELVES, required: true })
  shelf: MarketingShelf;

  @Prop({ type: String, required: true, unique: true })
  code: string;

  @Prop({ type: String, required: true, trim: true })
  name: string;

  @Prop({ type: String, required: true })
  kind: string;

  @Prop({ type: String, default: null })
  category: string | null;

  @Prop({ type: String, default: null })
  description: string | null;

  @Prop({ type: String, default: null })
  thumbnail: string | null;

  @Prop({ type: String, enum: MARKETING_ITEM_STATUSES, default: 'active' })
  status: MarketingItemStatus;

  @Prop({ type: [MarketingChangeSchema], default: [] })
  history: MarketingChange[];

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  createdAt?: Date;
  updatedAt?: Date;
}

export const MarketingItemSchema = SchemaFactory.createForClass(MarketingItem);
MarketingItemSchema.index({ shelf: 1, status: 1, createdAt: -1 });
