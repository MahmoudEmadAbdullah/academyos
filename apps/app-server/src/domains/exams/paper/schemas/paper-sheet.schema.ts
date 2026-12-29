import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PaperSheetDocument = PaperSheet & Document;

@Schema({ timestamps: true })
export class PaperSheet {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Exam', required: true })
  exam: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'ExamForm', required: true })
  form: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ type: Number, required: true })
  page: number;

  @Prop({ type: Number, required: true })
  code: number;

  @Prop({ type: Number, required: true })
  layoutVersion: number;

  createdAt?: Date;
}

export const PaperSheetSchema = SchemaFactory.createForClass(PaperSheet);

PaperSheetSchema.index({ code: 1 }, { unique: true });
PaperSheetSchema.index(
  { exam: 1, platformAccount: 1, page: 1 },
  { unique: true },
);
