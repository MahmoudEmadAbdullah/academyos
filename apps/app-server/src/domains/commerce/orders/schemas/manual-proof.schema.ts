import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { ProofStatus } from '@academyos/enums';

export type ManualProofDocument = ManualProof & Document;

@Schema({ timestamps: true })
export class ManualProof {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Order', required: true })
  order: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ required: true, trim: true })
  senderNumber: string;

  @Prop({ type: String, default: null })
  reference: string | null;

  @Prop({ type: Number, default: null })
  amountMinor: number | null;

  @Prop({ type: String, default: null })
  receipt: string | null;

  @Prop({ type: String, default: null })
  note: string | null;

  @Prop({ type: String, enum: Object.values(ProofStatus), default: ProofStatus.PENDING })
  status: ProofStatus;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  reviewedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  reviewedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ManualProofSchema = SchemaFactory.createForClass(ManualProof);

ManualProofSchema.plugin(scidPlugin, { type: ScidType.ManualProof });
ManualProofSchema.index({ platform: 1, order: 1, createdAt: -1 });
ManualProofSchema.index({ platform: 1, reference: 1, status: 1 });
ManualProofSchema.index({ platformAccount: 1, createdAt: -1 });
