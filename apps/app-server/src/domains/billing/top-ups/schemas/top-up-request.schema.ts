import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import {
  SubscriptionPeriod,
  TopUpPurpose,
  TopUpStatus,
  TransferMethodKind,
} from '@academyos/enums';

export type TopUpRequestDocument = TopUpRequest & Document;

export class TopUpMethodSnapshot {
  id: Types.ObjectId;
  kind: TransferMethodKind;
  label: { ar: string; en: string };
  number: string;
}

@Schema({ timestamps: true })
export class TopUpRequest {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: Number, required: true, min: 1 })
  amountMinor: number;

  @Prop({ type: Object, required: true })
  method: TopUpMethodSnapshot;

  @Prop({ type: String, required: true, trim: true })
  senderNumber: string;

  @Prop({ type: String, default: null })
  reference: string | null;

  @Prop({ type: String, required: true })
  proof: string;

  @Prop({ type: String, enum: Object.values(TopUpStatus), default: TopUpStatus.AWAITING_REVIEW })
  status: TopUpStatus;

  @Prop({ type: String, enum: Object.values(TopUpPurpose), default: TopUpPurpose.WALLET })
  purpose: TopUpPurpose;

  @Prop({ type: Object, default: null })
  intent: {
    platform: Types.ObjectId;
    plan: string;
    period: SubscriptionPeriod;
    promo?: { code: string; subscription: Types.ObjectId; discountMinor: number } | null;
  } | null;

  @Prop({ type: Number, default: null })
  approvedMinor: number | null;

  @Prop({ type: String, default: null })
  rejectReason: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  reviewedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  reviewedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const TopUpRequestSchema = SchemaFactory.createForClass(TopUpRequest);

TopUpRequestSchema.index({ user: 1, createdAt: -1 });
TopUpRequestSchema.index({ status: 1, createdAt: 1 });
TopUpRequestSchema.index(
  { 'method.id': 1, reference: 1 },
  {
    unique: true,
    partialFilterExpression: {
      reference: { $type: 'string' },
      status: { $in: [TopUpStatus.AWAITING_REVIEW, TopUpStatus.APPROVED] },
    },
  },
);
