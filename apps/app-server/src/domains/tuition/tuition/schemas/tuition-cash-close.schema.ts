import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { TuitionCashCloseStatus } from '@academyos/enums';

export type TuitionCashCloseDocument = TuitionCashClose & Document;

@Schema({ _id: false })
export class TuitionCashDenomination {
  @Prop({ type: Number, required: true }) valueMinor: number;
  @Prop({ type: Number, required: true }) count: number;
}
const TuitionCashDenominationSchema = SchemaFactory.createForClass(TuitionCashDenomination);

@Schema({ timestamps: true, collection: 'tuition_cash_closes' })
export class TuitionCashClose {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true }) platform: Types.ObjectId;
  @Prop({ type: Number, default: null }) closeNo: number | null;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) collector: Types.ObjectId;
  @Prop({ type: String, required: true, uppercase: true }) currency: string;
  @Prop({ type: String, enum: Object.values(TuitionCashCloseStatus), default: TuitionCashCloseStatus.SUBMITTED }) status: TuitionCashCloseStatus;

  @Prop({ type: Date, default: null }) from: Date | null;
  @Prop({ type: Date, required: true }) to: Date;

  @Prop({ type: Number, required: true }) receipts: number;
  @Prop({ type: Number, default: 0 }) reversed: number;
  @Prop({ type: Number, required: true }) expectedMinor: number;
  @Prop({ type: Number, required: true }) countedMinor: number;
  @Prop({ type: Number, required: true }) diffMinor: number;
  @Prop({ type: [TuitionCashDenominationSchema], default: null }) denominations: TuitionCashDenomination[] | null;
  @Prop({ type: String, default: null }) note: string | null;

  @Prop({ type: String, required: true }) idempotencyKey: string;
  @Prop({ type: [{ type: Types.ObjectId, ref: 'TuitionPayment' }], default: [] }) payments: Types.ObjectId[];

  @Prop({ type: Date, default: null }) confirmedAt: Date | null;
  @Prop({ type: Types.ObjectId, ref: 'User', default: null }) confirmedBy: Types.ObjectId | null;
  @Prop({ type: String, default: null }) confirmNote: string | null;

  @Prop({ type: Date, default: null }) reopenedAt: Date | null;
  @Prop({ type: Types.ObjectId, ref: 'User', default: null }) reopenedBy: Types.ObjectId | null;
  @Prop({ type: String, default: null }) reopenReason: string | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const TuitionCashCloseSchema = SchemaFactory.createForClass(TuitionCashClose);
TuitionCashCloseSchema.index({ platform: 1, idempotencyKey: 1 }, { unique: true });
TuitionCashCloseSchema.index({ platform: 1, closeNo: 1 }, { unique: true, partialFilterExpression: { closeNo: { $type: 'number' } } });
TuitionCashCloseSchema.index({ platform: 1, status: 1, createdAt: -1 });
TuitionCashCloseSchema.index({ platform: 1, collector: 1, createdAt: -1 });
