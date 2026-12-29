import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ClassSessionMode, ScheduleBoardColorBy, ScheduleBoardStatus } from '@academyos/enums';

export type ScheduleBoardDocument = ScheduleBoard & Document;

@Schema({ _id: false })
export class ScheduleBoardBreak {
  @Prop({ required: true })
  start: string;

  @Prop({ required: true })
  end: string;
}

@Schema({ _id: false })
export class ScheduleBoardSettings {
  @Prop({ type: [Number], default: [6, 0, 1, 2, 3, 4] })
  workDays: number[];

  @Prop({ default: '09:00' })
  dayStart: string;

  @Prop({ default: '21:00' })
  dayEnd: string;

  @Prop({ default: 30 })
  step: number;

  @Prop({ default: 90 })
  defaultDurationMin: number;

  @Prop({ default: 0 })
  gapMin: number;

  @Prop({ type: [SchemaFactory.createForClass(ScheduleBoardBreak)], default: [] })
  breaks: ScheduleBoardBreak[];
}

@Schema({ _id: false })
export class ScheduleBoardDemand {
  @Prop({ type: Types.ObjectId, ref: 'Course', required: true })
  course: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'StudentGroup', default: null })
  group: Types.ObjectId | null;

  @Prop({ required: true })
  sessions: number;
}

@Schema()
export class ScheduleBoardEntry {
  _id: Types.ObjectId;

  @Prop({ required: true })
  weekday: number;

  @Prop({ required: true })
  start: string;

  @Prop({ required: true })
  durationMin: number;

  @Prop({ type: String, enum: Object.values(ClassSessionMode), required: true })
  mode: ClassSessionMode;

  @Prop({ type: Types.ObjectId, default: null })
  room: Types.ObjectId | null;

  @Prop({ type: String, default: null })
  url: string | null;

  @Prop({ type: Types.ObjectId, ref: 'Course', default: null })
  course: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Instructor', default: null })
  instructor: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'StudentGroup', default: null })
  group: Types.ObjectId | null;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ type: String, default: '' })
  notes: string;

  @Prop({ type: String, default: null })
  once: string | null;
}

@Schema({ timestamps: true })
export class ScheduleBoard {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: SchemaFactory.createForClass(ScheduleBoardSettings), default: () => ({}) })
  settings: ScheduleBoardSettings;

  @Prop({ type: String, enum: Object.values(ScheduleBoardColorBy), default: ScheduleBoardColorBy.INSTRUCTOR })
  colorBy: ScheduleBoardColorBy;

  @Prop({ type: [SchemaFactory.createForClass(ScheduleBoardEntry)], default: [] })
  entries: ScheduleBoardEntry[];

  @Prop({ type: [SchemaFactory.createForClass(ScheduleBoardDemand)], default: [] })
  demand: ScheduleBoardDemand[];

  @Prop({ type: [SchemaFactory.createForClass(ScheduleBoardEntry)], default: [] })
  publishedEntries: ScheduleBoardEntry[];

  @Prop({ type: String, default: '', trim: true })
  name: string;

  @Prop({ type: String, default: null })
  startsOn: string | null;

  @Prop({ type: String, default: null })
  endsOn: string | null;

  @Prop({ type: [String], default: [] })
  holidays: string[];

  @Prop({ type: Boolean, default: true })
  remind: boolean;

  @Prop({ type: String, enum: Object.values(ScheduleBoardStatus), default: ScheduleBoardStatus.DRAFT })
  status: ScheduleBoardStatus;

  @Prop({ type: Boolean, default: false })
  dirty: boolean;

  @Prop({ type: Number, default: 0 })
  version: number;

  @Prop({ type: Date, default: null })
  publishedAt: Date | null;

  @Prop({ type: Number, default: 0 })
  revision: number;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ScheduleBoardSchema = SchemaFactory.createForClass(ScheduleBoard);

ScheduleBoardSchema.index({ platform: 1, startsOn: -1 });
export const LEGACY_SCHEDULE_BOARD_INDEX = 'platform_1_branch_1';
