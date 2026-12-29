import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { QuestionDifficulty, QuestionType } from '@academyos/enums';

export type QuestionDocument = Question & Document;

@Schema()
export class QuestionOption {
  _id: Types.ObjectId;

  @Prop({ required: true })
  text: string;
}
export const QuestionOptionSchema =
  SchemaFactory.createForClass(QuestionOption);

@Schema()
export class RubricPoint {
  _id: Types.ObjectId;

  @Prop({ required: true })
  text: string;

  @Prop({ type: Number, required: true })
  score: number;
}
export const RubricPointSchema = SchemaFactory.createForClass(RubricPoint);

export class QuestionContent {
  @Prop({ type: String, enum: Object.values(QuestionType), required: true })
  type: QuestionType;

  @Prop({
    type: String,
    enum: Object.values(QuestionDifficulty),
    required: true,
  })
  difficulty: QuestionDifficulty;

  @Prop({ type: Number, required: true })
  score: number;

  @Prop({ required: true })
  text: string;

  @Prop({ type: [QuestionOptionSchema], default: [] })
  options: QuestionOption[];

  @Prop({ type: Types.ObjectId, default: null })
  correctOption: Types.ObjectId | null;

  @Prop({ type: Boolean, default: null })
  correctBoolean: boolean | null;

  @Prop({ type: String, default: null })
  modelAnswer: string | null;

  @Prop({ type: [RubricPointSchema], default: [] })
  rubric: RubricPoint[];

  @Prop({ type: String, default: null })
  explanation: string | null;

  @Prop({ type: [String], default: [] })
  tags: string[];
}

@Schema({ timestamps: true })
export class Question extends QuestionContent {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'QuestionBank', required: true })
  bank: Types.ObjectId;

  @Prop({ required: true })
  textKey: string;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const QuestionSchema = SchemaFactory.createForClass(Question);

QuestionSchema.index({
  platform: 1,
  bank: 1,
  deleted: 1,
  type: 1,
  difficulty: 1,
});
QuestionSchema.index({ bank: 1, textKey: 1 });
