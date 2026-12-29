import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LessonProgressDocument = LessonProgress & Document;

@Schema({ _id: false })
export class CheckpointChoice {
  @Prop({ type: Number, required: true }) option: number;
  @Prop({ type: String, required: true }) text: string;
  @Prop({ type: Boolean, required: true }) correct: boolean;
  @Prop({ type: Date, required: true }) at: Date;
}

export const CheckpointChoiceSchema = SchemaFactory.createForClass(CheckpointChoice);

@Schema({ _id: false })
export class CheckpointAnswer {
  @Prop({ type: Types.ObjectId, required: true }) checkpoint: Types.ObjectId;
  @Prop({ type: Number, default: 0 }) attempts: number;
  @Prop({ type: [CheckpointChoiceSchema], default: [] }) choices: CheckpointChoice[];
  @Prop({ type: Date, default: null }) passedAt: Date | null;
}

export const CheckpointAnswerSchema = SchemaFactory.createForClass(CheckpointAnswer);

@Schema({ timestamps: true })
export class LessonProgress {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Course', required: true })
  course: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Lesson', required: true })
  lesson: Types.ObjectId;

  @Prop({ type: [[Number]], default: [] })
  watched: number[][];

  @Prop({ type: Number, default: 0 })
  watchedSec: number;

  @Prop({ type: [Number], default: [] })
  views: number[];

  @Prop({ type: { id: String, seq: Number }, _id: false, default: null })
  lastPlay: { id: string; seq: number } | null;

  @Prop({ type: Number, default: 0 })
  durationSec: number;

  @Prop({ type: Number, default: 0 })
  lastPositionSec: number;

  @Prop({ type: Date, default: null })
  lastBeatAt: Date | null;

  @Prop({ type: [CheckpointAnswerSchema], default: [] })
  checkpoints: CheckpointAnswer[];

  @Prop({ type: Date, default: null })
  completedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const LessonProgressSchema = SchemaFactory.createForClass(LessonProgress);

LessonProgressSchema.index({ platformAccount: 1, lesson: 1 }, { unique: true });
LessonProgressSchema.index({ platform: 1, course: 1, platformAccount: 1 });
LessonProgressSchema.index({ platformAccount: 1, course: 1 });
