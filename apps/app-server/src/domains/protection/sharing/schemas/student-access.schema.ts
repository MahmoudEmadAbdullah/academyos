import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type StudentAccessDocument = StudentAccess & Document;

@Schema({ timestamps: true })
export class StudentAccess {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ type: String, required: true })
  day: string;

  @Prop({ type: String, required: true })
  device: string;

  @Prop({ type: String, default: '' })
  city: string;

  @Prop({ type: String, default: null })
  country: string | null;

  @Prop({ type: Date, required: true })
  lastAt: Date;

  @Prop({ type: Date, required: true })
  expireAt: Date;
}

export const StudentAccessSchema = SchemaFactory.createForClass(StudentAccess);

StudentAccessSchema.index({ platformAccount: 1, day: 1, device: 1, city: 1 }, { unique: true });
StudentAccessSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });
