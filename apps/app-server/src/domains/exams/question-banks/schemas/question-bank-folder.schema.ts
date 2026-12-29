import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type QuestionBankFolderDocument = QuestionBankFolder & Document;

@Schema({ timestamps: true, collection: 'question_bank_folders' })
export class QuestionBankFolder {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ type: String, default: null })
  description: string | null;

  @Prop({ type: Types.ObjectId, ref: 'Course', default: null })
  course: Types.ObjectId | null;

  @Prop({ type: Number, default: 0 })
  order: number;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const QuestionBankFolderSchema =
  SchemaFactory.createForClass(QuestionBankFolder);

QuestionBankFolderSchema.index({ platform: 1, deleted: 1, order: 1 });
QuestionBankFolderSchema.index(
  { platform: 1, course: 1 },
  {
    unique: true,
    partialFilterExpression: { deleted: false, course: { $type: 'objectId' } },
  },
);
