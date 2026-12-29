import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { EntitlementKey, QUOTA_PACK_ENTITLEMENTS } from 'src/shared/constants';

export type QuotaPackDocument = HydratedDocument<QuotaPack>;

@Schema({ timestamps: true })
export class QuotaPack {
  @Prop({ required: true, lowercase: true, trim: true })
  key: string;

  @Prop({ type: String, enum: QUOTA_PACK_ENTITLEMENTS, required: true })
  entitlement: EntitlementKey;

  @Prop({ type: { ar: String, en: String }, _id: false, required: true })
  name: { ar: string; en: string };

  @Prop({ type: Number, required: true, min: 1 })
  amount: number;

  @Prop({ type: Number, required: true, min: 1 })
  priceMinor: number;

  @Prop({ type: Number, default: 0 })
  order: number;

  @Prop({ default: true })
  active: boolean;

  @Prop({ type: Number, default: 1 })
  seedVersion: number;

  @Prop({ default: false })
  deleted: boolean;
}

export const QuotaPackSchema = SchemaFactory.createForClass(QuotaPack);

QuotaPackSchema.index({ key: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
