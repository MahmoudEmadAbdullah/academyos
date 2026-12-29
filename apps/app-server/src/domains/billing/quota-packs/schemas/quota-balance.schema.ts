import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type QuotaBalanceDocument = HydratedDocument<QuotaBalance>;

@Schema({ timestamps: true })
export class QuotaBalance {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, required: true })
  key: string;

  @Prop({ type: Number, default: 0, min: 0 })
  remaining: number;
}

export const QuotaBalanceSchema = SchemaFactory.createForClass(QuotaBalance);

QuotaBalanceSchema.index({ platform: 1, key: 1 }, { unique: true });
