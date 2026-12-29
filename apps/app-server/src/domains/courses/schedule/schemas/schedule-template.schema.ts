import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ClassSessionMode, ScheduleTemplateStatus } from '@academyos/enums';

export type ScheduleTemplateDocument = ScheduleTemplate & Document;

@Schema({ _id: false })
export class ScheduleTemplateSlot {
  @Prop({ type: Number, required: true, min: 0, max: 6 })
  weekday: number;

  @Prop({ type: String, required: true })
  start: string;

  @Prop({ type: Number, required: true })
  durationMin: number;
}

const ScheduleTemplateSlotSchema = SchemaFactory.createForClass(ScheduleTemplateSlot);

@Schema({ timestamps: true })
export class ScheduleTemplate {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ type: String, default: '' })
  notes: string;

  @Prop({ type: Types.ObjectId, ref: 'Course', default: null })
  course: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'StudentGroup', default: null })
  group: Types.ObjectId | null;

  @Prop({ type: String, enum: Object.values(ClassSessionMode), required: true })
  mode: ClassSessionMode;

  @Prop({ type: String, default: null })
  url: string | null;

  @Prop({ type: String, default: null })
  place: string | null;

  @Prop({ type: Types.ObjectId, ref: 'Room', default: null })
  room: Types.ObjectId | null;

  @Prop({ type: [ScheduleTemplateSlotSchema], default: [] })
  slots: ScheduleTemplateSlot[];

  @Prop({ type: String, required: true })
  startsOn: string;

  @Prop({ type: String, required: true })
  endsOn: string;

  @Prop({ type: [String], default: [] })
  holidays: string[];

  @Prop({ type: Boolean, default: true })
  remind: boolean;

  @Prop({ type: String, enum: Object.values(ScheduleTemplateStatus), default: ScheduleTemplateStatus.DRAFT })
  status: ScheduleTemplateStatus;

  @Prop({ type: Number, default: 0 })
  version: number;

  @Prop({ type: Date, default: null })
  publishedAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ScheduleTemplateSchema = SchemaFactory.createForClass(ScheduleTemplate);

ScheduleTemplateSchema.index({ platform: 1, deleted: 1, createdAt: -1 });
