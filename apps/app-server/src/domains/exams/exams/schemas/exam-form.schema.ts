import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { QuestionContent } from '../../question-banks/schemas/question.schema';
import type { PaperLayout } from '../../paper/utils/paper-layout.util';

export type ExamFormDocument = ExamForm & Document;

@Schema()
export class FormQuestion extends QuestionContent {
  _id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Question', required: true })
  source: Types.ObjectId;
}
export const FormQuestionSchema = SchemaFactory.createForClass(FormQuestion);

@Schema({ timestamps: true })
export class ExamForm {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Exam', required: true })
  exam: Types.ObjectId;

  @Prop({ type: Number, required: true })
  index: number;

  @Prop({ type: [FormQuestionSchema], default: [] })
  questions: FormQuestion[];

  @Prop({ type: Object, default: null })
  paperLayout: PaperLayout | null;

  @Prop({ type: Object, default: null })
  paperGenericLayout: PaperLayout | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ExamFormSchema = SchemaFactory.createForClass(ExamForm);

ExamFormSchema.index({ exam: 1, index: 1 }, { unique: true });
