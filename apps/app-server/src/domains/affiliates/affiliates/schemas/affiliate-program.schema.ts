import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type AffiliateProgramDocument = HydratedDocument<AffiliateProgram>;

@Schema({ timestamps: true, collection: 'affiliate_programs' })
export class AffiliateProgram {
  @Prop({ type: String, required: true, unique: true, default: 'default' })
  key: string;

  @Prop({ type: Boolean, default: true })
  enabled: boolean;

  @Prop({ type: Number, required: true })
  rateBps: number;

  @Prop({ type: Number, required: true })
  holdDays: number;

  @Prop({ type: Number, required: true })
  minPayoutMinor: number;

  @Prop({ type: Number, required: true })
  cookieDays: number;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  updatedBy: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AffiliateProgramSchema = SchemaFactory.createForClass(AffiliateProgram);
