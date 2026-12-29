import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type QuotaPackPurchaseDocument = HydratedDocument<QuotaPackPurchase>;

@Schema({ timestamps: true })
export class QuotaPackPurchase {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  payer: Types.ObjectId;

  @Prop({ type: Object, required: true })
  pack: { key: string; entitlement: string; name: { ar: string; en: string }; amount: number; priceMinor: number };
}

export const QuotaPackPurchaseSchema = SchemaFactory.createForClass(QuotaPackPurchase);

QuotaPackPurchaseSchema.index({ platform: 1, createdAt: -1 });
