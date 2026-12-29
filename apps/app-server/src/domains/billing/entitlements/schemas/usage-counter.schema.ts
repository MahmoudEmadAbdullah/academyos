import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UsageCounterDocument = UsageCounter & Document;

@Schema({ timestamps: true })
export class UsageCounter {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, required: true })
  key: string;

  @Prop({ type: Date, required: true })
  periodStart: Date;

  @Prop({ type: Number, default: 0, min: 0 })
  used: number;
}

export const UsageCounterSchema = SchemaFactory.createForClass(UsageCounter);

UsageCounterSchema.index({ platform: 1, key: 1, periodStart: 1 }, { unique: true });
