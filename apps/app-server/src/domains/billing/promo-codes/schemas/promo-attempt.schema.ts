import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { PROMO_ATTEMPT_WINDOW_SEC } from 'src/shared/constants';

export type PromoAttemptDocument = PromoAttempt & Document;

@Schema()
export class PromoAttempt {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true, index: true })
  platform: Types.ObjectId;

  @Prop({ type: Date, default: () => new Date() })
  at: Date;
}

export const PromoAttemptSchema = SchemaFactory.createForClass(PromoAttempt);

PromoAttemptSchema.index({ at: 1 }, { expireAfterSeconds: PROMO_ATTEMPT_WINDOW_SEC });
