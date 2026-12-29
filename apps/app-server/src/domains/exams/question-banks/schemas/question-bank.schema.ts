import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type QuestionBankDocument = QuestionBank & Document;

@Schema({ timestamps: true })
export class QuestionBank {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ type: String, default: null })
  description: string | null;

  @Prop({ type: Types.ObjectId, ref: 'Course', default: null })
  course: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'QuestionBankFolder', default: null })
  folder: Types.ObjectId | null;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Lesson' }], default: [] })
  lessons: Types.ObjectId[];

  @Prop({ default: false })
  practiceEnabled: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Course', default: null })
  practiceCourse: Types.ObjectId | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const QuestionBankSchema = SchemaFactory.createForClass(QuestionBank);

QuestionBankSchema.index({ platform: 1, deleted: 1, createdAt: -1 });
QuestionBankSchema.index({ platform: 1, folder: 1, deleted: 1 });
