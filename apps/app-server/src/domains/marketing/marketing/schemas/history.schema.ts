import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ _id: false })
export class MarketingChange {
  @Prop({ type: Date, required: true })
  at: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  by: Types.ObjectId;

  @Prop({ type: String, required: true })
  field: string;

  @Prop({ type: String, default: null })
  from: string | null;

  @Prop({ type: String, default: null })
  to: string | null;
}
export const MarketingChangeSchema = SchemaFactory.createForClass(MarketingChange);

@Schema({ _id: false })
export class MarketingTag {
  @Prop({ type: String, default: null })
  source: string | null;

  @Prop({ type: String, default: null })
  medium: string | null;

  @Prop({ type: String, default: null })
  campaign: string | null;

  @Prop({ type: String, default: null })
  content: string | null;

  @Prop({ type: String, default: null })
  term: string | null;
}
export const MarketingTagSchema = SchemaFactory.createForClass(MarketingTag);
