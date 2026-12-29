import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

export type PlatformDailyStatsDocument = PlatformDailyStats & Document;

@Schema({ timestamps: false, versionKey: false })
export class PlatformDailyStats {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ required: true })
  day: string;

  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  counts: Record<string, number>;

  @Prop({ default: 0 })
  revenueMinor: number;

  @Prop({ type: String, default: null })
  currency: string | null;

  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  sources: Record<string, number>;

  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  breakdowns: Record<string, Record<string, number>>;
}

export const PlatformDailyStatsSchema = SchemaFactory.createForClass(PlatformDailyStats);

PlatformDailyStatsSchema.index({ platform: 1, day: 1 }, { unique: true });
