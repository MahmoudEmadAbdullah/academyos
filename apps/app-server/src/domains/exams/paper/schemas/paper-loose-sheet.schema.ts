import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { PaperMarkStatus, PaperStudentCodeIssue } from '@academyos/enums';

export type PaperLooseSheetDocument = PaperLooseSheet & Document;

export class PaperReadRow {
  @Prop({ type: String, required: true }) question: string;
  @Prop({ type: String, enum: Object.values(PaperMarkStatus), required: true })
  status: PaperMarkStatus;
  @Prop({ type: String, default: null }) value: string | null;
}

export class PaperPageRead {
  @Prop({ type: Types.ObjectId, ref: 'PaperScan', required: true })
  scan: Types.ObjectId;
  @Prop({
    type: [{ question: String, status: String, value: String, _id: false }],
    default: [],
  })
  rows: PaperReadRow[];
  @Prop({ type: Object, default: () => ({}) }) crops: Record<string, string>;
  @Prop({ type: [String], default: [] }) boxes: string[];
}

@Schema({ timestamps: true })
export class PaperLooseSheet {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Exam', required: true })
  exam: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'ExamForm', required: true })
  form: Types.ObjectId;

  @Prop({ type: Number, required: true })
  copy: number;

  @Prop({ type: Number, required: true })
  page: number;

  @Prop({ type: Number, required: true })
  code: number;

  @Prop({ type: Number, required: true })
  layoutVersion: number;

  @Prop({ type: Object, default: null })
  read: PaperPageRead | null;

  @Prop({ type: String, default: null })
  nameCrop: string | null;

  @Prop({ type: Boolean, default: false })
  generic: boolean;

  @Prop({ type: String, default: null })
  codeCrop: string | null;

  @Prop({ type: String, default: null })
  codeRead: string | null;

  @Prop({
    type: String,
    enum: [...Object.values(PaperStudentCodeIssue), null],
    default: null,
  })
  codeIssue: PaperStudentCodeIssue | null;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', default: null })
  assignedTo: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  assignedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  assignedAt: Date | null;

  createdAt?: Date;
}

export const PaperLooseSheetSchema =
  SchemaFactory.createForClass(PaperLooseSheet);

PaperLooseSheetSchema.index({ code: 1 }, { unique: true });
PaperLooseSheetSchema.index({ exam: 1, copy: 1, page: 1 }, { unique: true });
PaperLooseSheetSchema.index({ exam: 1, assignedTo: 1 });
