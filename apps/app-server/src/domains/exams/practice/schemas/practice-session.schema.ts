import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { PracticeReason, QuestionDifficulty, QuestionType } from '@academyos/enums';

export type PracticeSessionDocument = PracticeSession & Document;

@Schema({ _id: false })
export class PracticeOption {
  @Prop({ type: Types.ObjectId, required: true }) _id: Types.ObjectId;
  @Prop({ required: true }) text: string;
}
const PracticeOptionSchema = SchemaFactory.createForClass(PracticeOption);

@Schema({ _id: false })
export class PracticeItem {
  @Prop({ type: Types.ObjectId, ref: 'Question', required: true })
  question: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'QuestionBank', required: true })
  bank: Types.ObjectId;
  @Prop({ type: String, enum: Object.values(QuestionType), required: true })
  type: QuestionType;
  @Prop({
    type: String,
    enum: Object.values(QuestionDifficulty),
    required: true,
  })
  difficulty: QuestionDifficulty;
  @Prop({ type: String, enum: Object.values(PracticeReason), required: true })
  reason: PracticeReason;
  @Prop({ required: true }) text: string;
  @Prop({ type: [PracticeOptionSchema], default: [] })
  options: PracticeOption[];
  @Prop({ type: [String], default: [] }) tags: string[];

  @Prop({ type: Types.ObjectId, default: null })
  correctOption: Types.ObjectId | null;
  @Prop({ type: Boolean, default: null }) correctBoolean: boolean | null;
  @Prop({ type: String, default: null }) explanation: string | null;

  @Prop({ type: Types.ObjectId, default: null })
  answerOption: Types.ObjectId | null;
  @Prop({ type: Boolean, default: null }) answerBoolean: boolean | null;
  @Prop({ type: Boolean, default: null }) correct: boolean | null;
  @Prop({ type: Date, default: null }) answeredAt: Date | null;
}
const PracticeItemSchema = SchemaFactory.createForClass(PracticeItem);

@Schema({ timestamps: true })
export class PracticeSession {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ required: true })
  day: string;

  @Prop({ type: [PracticeItemSchema], default: [] })
  items: PracticeItem[];

  @Prop({ type: Date, default: null })
  completedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PracticeSessionSchema =
  SchemaFactory.createForClass(PracticeSession);

PracticeSessionSchema.index({ platformAccount: 1, day: 1 }, { unique: true });
PracticeSessionSchema.index({ platform: 1, day: 1 });
