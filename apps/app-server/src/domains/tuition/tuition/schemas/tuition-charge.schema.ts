import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { TuitionKind } from '@academyos/enums';

export type TuitionChargeDocument = TuitionCharge & Document;

@Schema({ timestamps: true, collection: 'tuition_charges' })
export class TuitionCharge {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  student: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Course', default: null })
  course: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'StudentSubscription', default: null })
  subscription: Types.ObjectId | null;

  @Prop({ type: String, default: null })
  label: string | null;

  @Prop({ type: String, default: null })
  dueOn: string | null;

  @Prop({ type: Types.ObjectId, ref: 'StudentGroup', default: null })
  group: Types.ObjectId | null;

  @Prop({ type: String, enum: Object.values(TuitionKind), required: true })
  kind: TuitionKind;

  @Prop({ type: String, default: null })
  month: string | null;

  @Prop({ type: Types.ObjectId, ref: 'ClassSession', default: null })
  session: Types.ObjectId | null;

  @Prop({ type: Number, required: true, min: 0 })
  amountMinor: number;

  @Prop({ type: String, required: true, uppercase: true })
  currency: string;

  @Prop({ type: Number, default: 0, min: 0 })
  discountMinor: number;

  @Prop({ type: String, default: null })
  discountReason: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  discountBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  discountAt: Date | null;

  @Prop({ type: Number, default: 0, min: 0 })
  paidMinor: number;

  @Prop({ type: String, default: null })
  joinedOn: string | null;

  @Prop({ type: Boolean, default: false })
  needsDecision: boolean;

  @Prop({ type: String, required: true })
  dedupeKey: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const TuitionChargeSchema = SchemaFactory.createForClass(TuitionCharge);
TuitionChargeSchema.index({ platform: 1, dedupeKey: 1 }, { unique: true });
TuitionChargeSchema.index({ platform: 1, student: 1, createdAt: -1 });
TuitionChargeSchema.index({ platform: 1, month: 1, course: 1 });
TuitionChargeSchema.index({ platform: 1, subscription: 1 }, { sparse: true });
