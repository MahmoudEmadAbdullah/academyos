import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type GuardianSettingsDocument = GuardianSettings & Document;

@Schema({ timestamps: true })
export class GuardianSettings {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true, unique: true })
  platform: Types.ObjectId;

  @Prop({ default: false })
  examResults: boolean;

  @Prop({ default: false })
  monthly: boolean;

  @Prop({ type: String, default: null })
  contactPhone: string | null;

  @Prop({ default: false })
  dailyReport: boolean;

  @Prop({ type: String, default: null })
  dailyReportTime: string | null;

  @Prop({ type: String, default: null })
  dailyReportDay: string | null;
}

export const GuardianSettingsSchema = SchemaFactory.createForClass(GuardianSettings);
