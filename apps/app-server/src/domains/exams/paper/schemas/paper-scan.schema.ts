import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { PaperScanProblem, PaperScanStatus } from '@academyos/enums';

export type PaperScanDocument = PaperScan & Document;

export class PaperScanPage {
  @Prop({ type: Number, required: true }) index: number;
  @Prop({
    type: String,
    enum: [PaperScanStatus.MATCHED, PaperScanStatus.REJECTED],
    required: true,
  })
  status: PaperScanStatus;
  @Prop({
    type: String,
    enum: [...Object.values(PaperScanProblem), null],
    default: null,
  })
  problem: PaperScanProblem | null;
  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', default: null })
  platformAccount: Types.ObjectId | null;
  @Prop({ type: Types.ObjectId, ref: 'ExamAttempt', default: null })
  attempt: Types.ObjectId | null;
  @Prop({ type: Number, default: null }) sheetPage: number | null;
  @Prop({ type: Number, default: 0 }) review: number;
  @Prop({ type: Number, default: null }) copy: number | null;
}

@Schema({ timestamps: true })
export class PaperScan {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Exam', required: true })
  exam: Types.ObjectId;

  @Prop({ type: String, required: true })
  key: string;

  @Prop({ type: String, required: true })
  mimetype: string;

  @Prop({ type: Number, default: 0 })
  sizeInBytes: number;

  @Prop({
    type: String,
    enum: Object.values(PaperScanStatus),
    default: PaperScanStatus.UPLOADED,
  })
  status: PaperScanStatus;

  @Prop({
    type: String,
    enum: [...Object.values(PaperScanProblem), null],
    default: null,
  })
  problem: PaperScanProblem | null;

  @Prop({
    type: [
      {
        index: Number,
        status: String,
        problem: String,
        platformAccount: Types.ObjectId,
        attempt: Types.ObjectId,
        sheetPage: Number,
        review: Number,
        copy: Number,
        _id: false,
      },
    ],
    default: [],
  })
  pages: PaperScanPage[];

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  uploadedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  processedAt: Date | null;

  @Prop({ type: Date, default: null })
  purgedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PaperScanSchema = SchemaFactory.createForClass(PaperScan);

PaperScanSchema.index({ key: 1 }, { unique: true });
PaperScanSchema.index({ exam: 1, createdAt: -1 });
PaperScanSchema.index({ status: 1, createdAt: 1 });
