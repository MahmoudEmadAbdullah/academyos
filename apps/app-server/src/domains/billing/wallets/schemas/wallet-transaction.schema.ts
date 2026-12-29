import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { WalletDirection, WalletReason } from '@academyos/enums';

export type WalletTransactionDocument = WalletTransaction & Document;

export type WalletRefKind = 'top_up' | 'subscription' | 'quota_pack' | 'payment' | 'affiliate_payout';

@Schema({ timestamps: true })
export class WalletTransaction {
  @Prop({ type: Types.ObjectId, ref: 'UserWallet', required: true })
  wallet: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(WalletDirection), required: true })
  direction: WalletDirection;

  @Prop({ type: String, enum: Object.values(WalletReason), required: true })
  reason: WalletReason;

  @Prop({ type: Number, required: true, min: 1 })
  amountMinor: number;

  @Prop({ type: Number, default: null })
  balanceAfterMinor: number | null;

  @Prop({ type: { kind: String, id: Types.ObjectId }, _id: false, default: null })
  ref: { kind: WalletRefKind; id: Types.ObjectId } | null;

  @Prop({ type: String, default: '' })
  note: string;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  actor: Types.ObjectId | null;

  @Prop({ type: String, required: true })
  idempotencyKey: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const WalletTransactionSchema = SchemaFactory.createForClass(WalletTransaction);

WalletTransactionSchema.index({ idempotencyKey: 1 }, { unique: true });
WalletTransactionSchema.index({ user: 1, createdAt: -1 });
WalletTransactionSchema.index({ reason: 1, direction: 1, createdAt: 1 });
