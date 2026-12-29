import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { LessonKind } from '@academyos/enums';

export type LessonDocument = Lesson & Document;

@Schema({ _id: true })
export class LessonCheckpoint {
  _id: Types.ObjectId;

  @Prop({ type: Number, required: true }) atSec: number;
  @Prop({ type: String, required: true, trim: true }) question: string;
  @Prop({ type: [String], required: true }) options: string[];
  @Prop({ type: Number, required: true }) correct: number;
}

export const LessonCheckpointSchema = SchemaFactory.createForClass(LessonCheckpoint);

@Schema({ _id: true })
export class LessonAttachment {
  _id: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Media', required: true }) media: Types.ObjectId;
  @Prop({ type: String, required: true }) title: string;
}

export const LessonAttachmentSchema = SchemaFactory.createForClass(LessonAttachment);

@Schema({ timestamps: true })
export class Lesson {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Course', required: true })
  course: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'CourseSection', default: null })
  section: Types.ObjectId | null;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ type: String, enum: Object.values(LessonKind), required: true })
  kind: LessonKind;

  @Prop({ type: Types.ObjectId, ref: 'Media', default: null })
  media: Types.ObjectId | null;

  @Prop({ type: [LessonAttachmentSchema], default: [] })
  attachments: LessonAttachment[];

  @Prop({ type: String, default: null })
  body: string | null;

  @Prop({ type: Number, default: null })
  durationSec: number | null;

  @Prop({ default: false })
  preview: boolean;

  @Prop({ type: [LessonCheckpointSchema], default: [] })
  checkpoints: LessonCheckpoint[];

  @Prop({ type: Number, default: 0 })
  position: number;

  @Prop({ type: Types.ObjectId, ref: 'Exam', default: null })
  homework: Types.ObjectId | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const LessonSchema = SchemaFactory.createForClass(Lesson);

LessonSchema.plugin(scidPlugin, { type: ScidType.Lesson });
LessonSchema.index({ course: 1, deleted: 1, section: 1, position: 1 });
LessonSchema.index({ platform: 1, deleted: 1 });
