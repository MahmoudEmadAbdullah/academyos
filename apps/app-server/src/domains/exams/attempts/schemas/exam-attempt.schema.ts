import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import {
  AttemptStatus,
  ExamDelivery,
  GradeSource,
  PaperMarkStatus,
  RubricState,
} from '@academyos/enums';

export type ExamAttemptDocument = ExamAttempt & Document;

export class RubricMark {
  @Prop({ type: Types.ObjectId, required: true }) point: Types.ObjectId;
  @Prop({ type: String, enum: Object.values(RubricState), required: true })
  state: RubricState;
}

@Schema({ _id: false })
export class AttemptAnswer {
  @Prop({ type: Types.ObjectId, required: true })
  question: Types.ObjectId;

  @Prop({ type: Types.ObjectId, default: null })
  option: Types.ObjectId | null;

  @Prop({ type: Boolean, default: null })
  boolean: boolean | null;

  @Prop({ type: String, default: null })
  text: string | null;

  @Prop({ type: String, default: null })
  textHash: string | null;

  @Prop({ type: Number, default: null })
  score: number | null;

  @Prop({
    type: String,
    enum: [...Object.values(GradeSource), null],
    default: null,
  })
  source: GradeSource | null;

  @Prop({ type: Boolean, default: false })
  needsReview: boolean;

  @Prop({ type: String, default: null })
  reason: string | null;

  @Prop({ type: Number, default: null })
  confidence: number | null;

  @Prop({
    type: [{ point: Types.ObjectId, state: String, _id: false }],
    default: [],
  })
  rubric: RubricMark[];

  @Prop({ type: Number, default: null })
  aiScore: number | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  gradedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  gradedAt: Date | null;

  @Prop({ type: Date, default: null })
  answeredAt: Date | null;

  @Prop({ type: String, default: null })
  crop: string | null;

  @Prop({
    type: String,
    enum: [...Object.values(PaperMarkStatus), null],
    default: null,
  })
  mark: PaperMarkStatus | null;

  @Prop({ type: Date, default: null })
  aiTriedAt: Date | null;
}
export const AttemptAnswerSchema = SchemaFactory.createForClass(AttemptAnswer);

@Schema({ timestamps: true })
export class ExamAttempt {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Exam', required: true })
  exam: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'ExamForm', required: true })
  form: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({
    type: String,
    enum: Object.values(AttemptStatus),
    default: AttemptStatus.IN_PROGRESS,
  })
  status: AttemptStatus;

  @Prop({
    type: String,
    enum: Object.values(ExamDelivery),
    default: ExamDelivery.ONLINE,
  })
  delivery: ExamDelivery;

  @Prop({
    type: [{ page: Number, scan: Types.ObjectId, at: Date, _id: false }],
    default: [],
  })
  paperPages: Array<{ page: number; scan: Types.ObjectId; at: Date }>;

  @Prop({ type: Date, required: true })
  startedAt: Date;

  @Prop({ type: Date, required: true })
  dueAt: Date;

  @Prop({ type: Date, default: null })
  submittedAt: Date | null;

  @Prop({
    type: [
      {
        at: Date,
        from: Number,
        to: Number,
        reason: String,
        by: Types.ObjectId,
        _id: false,
      },
    ],
    default: [],
  })
  corrections: {
    at: Date;
    from: number;
    to: number;
    reason: string;
    by: Types.ObjectId | null;
  }[];

  @Prop({ type: [Types.ObjectId], default: [] })
  order: Types.ObjectId[];

  @Prop({ type: Object, default: () => ({}) })
  optionOrder: Record<string, string[]>;

  @Prop({ type: [AttemptAnswerSchema], default: [] })
  answers: AttemptAnswer[];

  @Prop({ type: Number, default: 0 })
  score: number;

  @Prop({ type: Number, default: 0 })
  maxScore: number;

  @Prop({ type: Number, default: 0 })
  blurCount: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ExamAttemptSchema = SchemaFactory.createForClass(ExamAttempt);

ExamAttemptSchema.index({ exam: 1, platformAccount: 1 }, { unique: true });
ExamAttemptSchema.index({ platform: 1, platformAccount: 1, createdAt: -1 });
ExamAttemptSchema.index({ status: 1, dueAt: 1 });
