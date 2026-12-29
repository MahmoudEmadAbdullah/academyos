import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { TuitionReminderChannel } from '@academyos/enums';

export type TuitionReminderDocument = TuitionReminder & Document;

@Schema({ timestamps: true, collection: 'tuition_reminders' })
export class TuitionReminder {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true }) platform: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true }) student: Types.ObjectId;
  @Prop({ type: String, required: true }) month: string;
  @Prop({ type: String, enum: Object.values(TuitionReminderChannel), required: true }) channel: TuitionReminderChannel;
  @Prop({ type: Number, required: true }) dueMinor: number;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) sentBy: Types.ObjectId;
  createdAt?: Date;
}

export const TuitionReminderSchema = SchemaFactory.createForClass(TuitionReminder);
TuitionReminderSchema.index({ platform: 1, student: 1, month: 1, channel: 1, createdAt: -1 });
