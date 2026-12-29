import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ClassSessionMode, ClassSessionStatus, MeetingProvider } from '@academyos/enums';

export type ClassSessionDocument = ClassSession & Document;

@Schema({ _id: false })
export class ClassSessionMeeting {
  @Prop({ type: String, enum: Object.values(MeetingProvider), required: true })
  provider: MeetingProvider;

  @Prop({ type: String, required: true })
  externalId: string;
}

const ClassSessionMeetingSchema = SchemaFactory.createForClass(ClassSessionMeeting);

@Schema({ timestamps: true })
export class ClassSession {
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

  @Prop({ type: Date, required: true })
  startsAt: Date;

  @Prop({ type: Number, required: true })
  durationMin: number;

  @Prop({ type: String, enum: Object.values(ClassSessionMode), required: true })
  mode: ClassSessionMode;

  @Prop({ type: String, default: null })
  url: string | null;

  @Prop({ type: ClassSessionMeetingSchema, default: null })
  meeting: ClassSessionMeeting | null;

  @Prop({ type: String, default: null })
  place: string | null;

  @Prop({ type: String, default: null })
  series: string | null;

  @Prop({ type: Boolean, default: true })
  remind: boolean;

  @Prop({ type: Date, default: null })
  remindedAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'Room', default: null })
  room: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'ScheduleTemplate', default: null })
  template: Types.ObjectId | null;

  @Prop({ type: Number, default: null })
  templateVersion: number | null;

  @Prop({ type: Types.ObjectId, ref: 'ScheduleBoard', default: null })
  board: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Instructor', default: null })
  instructor: Types.ObjectId | null;

  @Prop({ type: Boolean, default: false })
  exception: boolean;

  @Prop({ type: String, default: null })
  occurrence: string | null;

  @Prop({ type: String, enum: Object.values(ClassSessionStatus), default: ClassSessionStatus.SCHEDULED })
  status: ClassSessionStatus;

  @Prop({ type: String, default: null })
  cancelReason: string | null;

  @Prop({ type: Types.ObjectId, ref: 'ClassSession', default: null })
  rescheduledFrom: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  attendanceOpenedAt: Date | null;

  @Prop({ type: Date, default: null })
  attendanceClosedAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ClassSessionSchema = SchemaFactory.createForClass(ClassSession);

ClassSessionSchema.index({ platform: 1, deleted: 1, startsAt: 1 });
ClassSessionSchema.index({ remind: 1, remindedAt: 1, deleted: 1, startsAt: 1 });
ClassSessionSchema.index({ platform: 1, series: 1 });
ClassSessionSchema.index({ platform: 1, template: 1, startsAt: 1 });
ClassSessionSchema.index({ platform: 1, board: 1, startsAt: 1 });
ClassSessionSchema.index({ platform: 1, instructor: 1, startsAt: 1 });
ClassSessionSchema.index({ attendanceClosedAt: 1, attendanceOpenedAt: 1, startsAt: 1 });
