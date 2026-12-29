import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import {
  AssessmentType,
  ExamAudience,
  ExamDelivery,
  ExamGradingMode,
  ExamKind,
  ExamResultPolicy,
  ExamReveal,
  ExamStatus,
  PaperAnswerScript,
  QuestionDifficulty,
  QuestionType,
  VoidPolicy,
} from '@academyos/enums';

export type ExamDocument = Exam & Document;

export class BlueprintSlot {
  @Prop({ type: String, enum: Object.values(QuestionType), required: true })
  type: QuestionType;

  @Prop({
    type: String,
    enum: Object.values(QuestionDifficulty),
    default: null,
  })
  difficulty: QuestionDifficulty | null;

  @Prop({ type: Types.ObjectId, ref: 'QuestionBank', default: null })
  bank?: Types.ObjectId | null;

  @Prop({ type: Number, required: true })
  count: number;
}

export class ExamBlueprint {
  @Prop({ type: Types.ObjectId, ref: 'QuestionBank', default: null })
  bank: Types.ObjectId | null;

  @Prop({
    type: [{ type: Types.ObjectId, ref: 'QuestionBank' }],
    default: undefined,
  })
  banks?: Types.ObjectId[];

  @Prop({ type: Number, default: 1 })
  forms: number;

  @Prop({
    type: [
      {
        type: { type: String },
        difficulty: String,
        bank: Types.ObjectId,
        count: Number,
        _id: false,
      },
    ],
    default: [],
  })
  slots: BlueprintSlot[];

  @Prop({ type: [String], default: [] })
  tags: string[];
}

export class VoidedQuestion {
  @Prop({ type: Types.ObjectId, required: true })
  question: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(VoidPolicy), required: true })
  policy: VoidPolicy;
}

export class ExamAiUsage {
  @Prop({ type: Number, default: 0 }) calls: number;
  @Prop({ type: Number, default: 0 }) answers: number;
  @Prop({ type: Number, default: 0 }) skipped: number;
  @Prop({ type: Number, default: 0 }) estimatedTokens: number;
  @Prop({ type: Date, default: null }) lastRunAt: Date | null;
}

export class ExamPaperSettings {
  @Prop({ type: Number, default: null })
  essayLines: number | null;

  @Prop({ type: String, default: null })
  answerScript: PaperAnswerScript | null;

  @Prop({ type: Boolean, default: false })
  aiReading: boolean;

  @Prop({ type: Date, default: null })
  aiLockUntil: Date | null;
}

@Schema({ timestamps: true })
export class Exam {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ type: String, default: null })
  instructions: string | null;

  @Prop({
    type: String,
    enum: Object.values(ExamStatus),
    default: ExamStatus.DRAFT,
  })
  status: ExamStatus;

  @Prop({
    type: String,
    enum: Object.values(ExamDelivery),
    default: ExamDelivery.ONLINE,
  })
  delivery: ExamDelivery;

  @Prop({ type: Object, default: null })
  paper: ExamPaperSettings | null;

  @Prop({
    type: String,
    enum: Object.values(ExamAudience),
    default: ExamAudience.ALL,
  })
  audience: ExamAudience;

  @Prop({ type: Types.ObjectId, ref: 'Course', default: null })
  course: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'StudentGroup', default: null })
  group: Types.ObjectId | null;

  @Prop({ type: String, enum: Object.values(ExamKind), default: ExamKind.EXAM })
  kind: ExamKind;

  @Prop({ type: Types.ObjectId, ref: 'Lesson', default: null })
  lesson: Types.ObjectId | null;

  @Prop({
    type: Object,
    default: () => ({ bank: null, banks: [], forms: 1, slots: [], tags: [] }),
  })
  blueprint: ExamBlueprint;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Lesson' }], default: [] })
  lessons: Types.ObjectId[];

  @Prop({ type: String, enum: Object.values(AssessmentType), default: null })
  assessment: AssessmentType | null;

  @Prop({ type: Date, default: null })
  opensAt: Date | null;

  @Prop({ type: Date, default: null })
  closesAt: Date | null;

  @Prop({ type: Number, default: null })
  durationMin: number | null;

  @Prop({ type: Boolean, default: true })
  shuffleQuestions: boolean;

  @Prop({ type: Boolean, default: true })
  shuffleOptions: boolean;

  @Prop({
    type: String,
    enum: Object.values(ExamGradingMode),
    default: ExamGradingMode.AI_REVIEW,
  })
  gradingMode: ExamGradingMode;

  @Prop({
    type: String,
    enum: Object.values(ExamResultPolicy),
    default: ExamResultPolicy.MANUAL,
  })
  resultPolicy: ExamResultPolicy;

  @Prop({
    type: String,
    enum: Object.values(ExamReveal),
    default: ExamReveal.SCORE,
  })
  reveal: ExamReveal;

  @Prop({ type: Date, default: null })
  resultsReleasedAt: Date | null;

  @Prop({ type: Date, default: null })
  releaseAt: Date | null;

  @Prop({
    type: [{ at: Date, by: Types.ObjectId, reason: String, _id: false }],
    default: [],
  })
  resultsWithdrawals: { at: Date; by: Types.ObjectId | null; reason: string }[];

  @Prop({
    type: [{ question: Types.ObjectId, policy: String, _id: false }],
    default: [],
  })
  voided: VoidedQuestion[];

  @Prop({ type: Number, default: 0 })
  assignSeq: number;

  @Prop({
    type: Object,
    default: () => ({
      calls: 0,
      answers: 0,
      skipped: 0,
      estimatedTokens: 0,
      lastRunAt: null,
    }),
  })
  aiUsage: ExamAiUsage;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ExamSchema = SchemaFactory.createForClass(Exam);

ExamSchema.index({ platform: 1, deleted: 1, createdAt: -1 });
ExamSchema.index({ status: 1, closesAt: 1 });
ExamSchema.index({ platform: 1, lesson: 1, deleted: 1 });
