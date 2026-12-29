import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { PromoDiscountKind, SubscriptionPeriod } from '@academyos/enums';

export type PromoCodeDocument = PromoCode & Document;

@Schema({ timestamps: true })
export class PromoCode {
  @Prop({ type: String, required: true, uppercase: true, trim: true })
  code: string;

  @Prop({ type: String, default: '' })
  description: string;

  @Prop({ type: String, enum: Object.values(PromoDiscountKind), required: true })
  kind: PromoDiscountKind;

  @Prop({ type: Number, required: true })
  value: number;

  @Prop({ type: [String], default: [] })
  plans: string[];

  @Prop({ type: [String], enum: Object.values(SubscriptionPeriod), default: [] })
  periods: SubscriptionPeriod[];

  @Prop({ type: Number, default: null })
  maxUses: number | null;

  @Prop({ type: Number, default: 0 })
  usedCount: number;

  @Prop({ type: Date, default: null })
  startsAt: Date | null;

  @Prop({ type: Date, default: null })
  endsAt: Date | null;

  @Prop({ default: true })
  active: boolean;

  @Prop({ default: false })
  deleted: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PromoCodeSchema = SchemaFactory.createForClass(PromoCode);

PromoCodeSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
