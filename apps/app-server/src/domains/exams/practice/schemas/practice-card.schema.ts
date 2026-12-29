import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PracticeCardDocument = PracticeCard & Document;

@Schema({ timestamps: true })
export class PracticeCard {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Question', required: true })
  question: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'QuestionBank', required: true })
  bank: Types.ObjectId;

  @Prop({ type: Number, default: 0 })
  box: number;

  @Prop({ type: Date, required: true })
  dueAt: Date;

  @Prop({ type: Number, default: 0 })
  seen: number;

  @Prop({ type: Number, default: 0 })
  correct: number;

  @Prop({ type: Boolean, default: false })
  lastCorrect: boolean;

  @Prop({ type: Date, default: null })
  lastAnsweredAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PracticeCardSchema = SchemaFactory.createForClass(PracticeCard);

PracticeCardSchema.index({ platformAccount: 1, question: 1 }, { unique: true });
PracticeCardSchema.index({ platform: 1, bank: 1 });
