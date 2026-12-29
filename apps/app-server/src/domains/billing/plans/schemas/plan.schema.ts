import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { EntitlementValues } from 'src/shared/constants';
import { PlanKind } from '@academyos/enums';

export type PlanDocument = Plan & Document;

export class PlanPrices {
  monthly: number;
  quarterly: number;
  yearly: number;
}

@Schema({ timestamps: true })
export class Plan {
  @Prop({ required: true, lowercase: true, trim: true })
  key: string;

  @Prop({ type: String, enum: Object.values(PlanKind), required: true })
  kind: PlanKind;

  @Prop({ type: { ar: String, en: String }, _id: false, required: true })
  name: { ar: string; en: string };

  @Prop({ type: { ar: String, en: String }, _id: false, default: () => ({ ar: '', en: '' }) })
  description: { ar: string; en: string };

  @Prop({ type: [{ ar: String, en: String, _id: false }], default: () => [] })
  features: { ar: string; en: string }[];

  @Prop({ type: { monthly: Number, quarterly: Number, yearly: Number }, _id: false, default: null })
  prices: PlanPrices | null;

  @Prop({ type: Types.ObjectId, ref: 'Currency', default: null })
  currency: Types.ObjectId | null;

  @Prop({ type: Object, default: () => ({}) })
  entitlements: EntitlementValues;

  @Prop({ type: Number, default: 0 })
  order: number;

  @Prop({ type: Number, default: 1 })
  seedVersion: number;

  @Prop({ default: false })
  recommended: boolean;

  @Prop({ default: true })
  visible: boolean;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PlanSchema = SchemaFactory.createForClass(Plan);

PlanSchema.index({ key: 1, currency: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
