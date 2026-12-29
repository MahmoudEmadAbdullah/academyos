import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PromoRedemptionDocument = PromoRedemption & Document;

@Schema({ timestamps: true })
export class PromoRedemption {
  @Prop({ type: Types.ObjectId, ref: 'PromoCode', required: true })
  promo: Types.ObjectId;

  @Prop({ type: String, required: true })
  code: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  payer: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Subscription', required: true })
  subscription: Types.ObjectId;

  @Prop({ type: Number, required: true })
  discountMinor: number;

  createdAt?: Date;
}

export const PromoRedemptionSchema = SchemaFactory.createForClass(PromoRedemption);

PromoRedemptionSchema.index({ promo: 1, platform: 1 }, { unique: true });
PromoRedemptionSchema.index({ subscription: 1 });
