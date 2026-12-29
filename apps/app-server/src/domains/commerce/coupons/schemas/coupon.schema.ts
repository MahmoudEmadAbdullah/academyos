import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { CouponKind } from '@academyos/enums';

export type CouponDocument = Coupon & Document;

@Schema({ timestamps: true })
export class Coupon {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ required: true, uppercase: true, trim: true })
  code: string;

  @Prop({ type: String, enum: Object.values(CouponKind), required: true })
  kind: CouponKind;

  @Prop({ type: Number, required: true, min: 1 })
  value: number;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Offer' }], default: [] })
  offers: Types.ObjectId[];

  @Prop({ type: Number, default: null, min: 1 })
  maxUses: number | null;

  @Prop({ type: Date, default: null })
  startsAt: Date | null;

  @Prop({ type: Date, default: null })
  endsAt: Date | null;

  @Prop({ default: true })
  active: boolean;

  @Prop({ type: Number, default: 0 })
  usedCount: number;

  @Prop({ type: Number, default: 0 })
  discountMinor: number;

  @Prop({ type: Number, default: 0 })
  revenueMinor: number;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CouponSchema = SchemaFactory.createForClass(Coupon);

CouponSchema.index({ platform: 1, code: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
