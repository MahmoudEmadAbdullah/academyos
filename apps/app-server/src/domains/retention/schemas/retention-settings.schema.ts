import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RetentionSettingsDocument = RetentionSettings & Document;

@Schema({ timestamps: true })
export class RetentionSettings {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true, unique: true })
  platform: Types.ObjectId;

  @Prop({ default: false })
  checkoutAutoRemind: boolean;

  @Prop({ default: false })
  practiceRemind: boolean;
}

export const RetentionSettingsSchema = SchemaFactory.createForClass(RetentionSettings);
