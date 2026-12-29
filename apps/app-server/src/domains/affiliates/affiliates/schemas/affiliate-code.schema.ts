import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type AffiliateCodeDocument = HydratedDocument<AffiliateCode>;

@Schema({ timestamps: true, collection: 'affiliate_codes' })
export class AffiliateCode {
  @Prop({ type: Types.ObjectId, ref: 'Affiliate', required: true, index: true })
  affiliate: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: String, required: true, unique: true })
  code: string;

  @Prop({ type: Boolean, default: true })
  active: boolean;

  @Prop({ type: String, default: null })
  label: string | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AffiliateCodeSchema = SchemaFactory.createForClass(AffiliateCode);
