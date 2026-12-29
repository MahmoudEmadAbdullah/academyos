import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { TuitionMethod } from '@academyos/enums';

export type TuitionPaymentDocument = TuitionPayment & Document;

@Schema({ _id: false })
export class TuitionAllocation {
  @Prop({ type: Types.ObjectId, ref: 'TuitionCharge', required: true })
  charge: Types.ObjectId;

  @Prop({ type: Number, required: true, min: 1 })
  amountMinor: number;
}
const TuitionAllocationSchema = SchemaFactory.createForClass(TuitionAllocation);

@Schema({ timestamps: true, collection: 'tuition_payments' })
export class TuitionPayment {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  student: Types.ObjectId;

  @Prop({ type: Number, required: true })
  receiptNo: number;

  @Prop({ type: Number, required: true, min: 1 })
  amountMinor: number;

  @Prop({ type: String, required: true, uppercase: true })
  currency: string;

  @Prop({ type: String, enum: Object.values(TuitionMethod), default: TuitionMethod.CASH })
  method: TuitionMethod;

  @Prop({ type: [TuitionAllocationSchema], default: [] })
  allocations: TuitionAllocation[];

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  collectedBy: Types.ObjectId;

  @Prop({ type: String, required: true })
  idempotencyKey: string;

  @Prop({ type: Date, default: null })
  reversedAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  reversedBy: Types.ObjectId | null;

  @Prop({ type: String, default: null })
  reverseReason: string | null;

  @Prop({ type: Types.ObjectId, ref: 'TuitionCashClose', default: null })
  cashClose: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const TuitionPaymentSchema = SchemaFactory.createForClass(TuitionPayment);
TuitionPaymentSchema.index({ platform: 1, idempotencyKey: 1 }, { unique: true });
TuitionPaymentSchema.index({ platform: 1, receiptNo: 1 }, { unique: true });
TuitionPaymentSchema.index({ platform: 1, student: 1, createdAt: -1 });
TuitionPaymentSchema.index({ platform: 1, collectedBy: 1, createdAt: -1 });
TuitionPaymentSchema.index({ platform: 1, collectedBy: 1, cashClose: 1 });

@Schema({ collection: 'tuition_counters' })
export class TuitionCounter {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true, unique: true })
  platform: Types.ObjectId;

  @Prop({ type: Number, default: 0 })
  seq: number;

  @Prop({ type: Number, default: 0 })
  closeSeq: number;
}
export type TuitionCounterDocument = TuitionCounter & Document;
export const TuitionCounterSchema = SchemaFactory.createForClass(TuitionCounter);
