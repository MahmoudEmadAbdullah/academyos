import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PaperScanLinkDocument = PaperScanLink & Document;

@Schema({ timestamps: true })
export class PaperScanLink {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Exam', required: true })
  exam: Types.ObjectId;

  @Prop({ type: String, required: true, select: false })
  tokenHash: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  @Prop({ type: Date, required: true })
  expiresAt: Date;

  @Prop({ type: Date, default: null })
  revokedAt: Date | null;

  createdAt?: Date;
}

export const PaperScanLinkSchema = SchemaFactory.createForClass(PaperScanLink);

PaperScanLinkSchema.index({ tokenHash: 1 }, { unique: true });
PaperScanLinkSchema.index({ exam: 1, revokedAt: 1, expiresAt: 1 });
PaperScanLinkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86_400 });
