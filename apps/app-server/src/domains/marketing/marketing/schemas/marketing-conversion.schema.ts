import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { MARKETING_CONVERSION_KINDS, type MarketingConversionKind } from 'src/shared/constants';

export type MarketingConversionDocument = HydratedDocument<MarketingConversion>;

@Schema({ timestamps: true, collection: 'marketing_conversions' })
export class MarketingConversion {
  @Prop({ type: String, required: true, unique: true })
  key: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Platform', default: null })
  platform: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Subscription', default: null })
  subscription: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'WalletTransaction', required: true })
  charge: Types.ObjectId;

  @Prop({ type: String, enum: MARKETING_CONVERSION_KINDS, required: true })
  kind: MarketingConversionKind;

  @Prop({ type: Number, required: true, min: 0 })
  cashMinor: number;

  @Prop({ type: Number, required: true, min: 0 })
  chargeMinor: number;

  @Prop({ type: Date, required: true })
  at: Date;

  @Prop({ type: Date, default: null })
  reversedAt: Date | null;

  createdAt?: Date;
}

export const MarketingConversionSchema = SchemaFactory.createForClass(MarketingConversion);
MarketingConversionSchema.index({ platform: 1 }, { unique: true, partialFilterExpression: { kind: 'first' } });
MarketingConversionSchema.index({ user: 1, at: 1 });
MarketingConversionSchema.index({ subscription: 1 });
