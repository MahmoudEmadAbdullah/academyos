import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { PAYMENT_EVENT_REJECTED_TTL_SEC } from 'src/shared/constants';
import {
  BillingGatewayKey,
  PaymentEventChannel,
  PaymentEventOutcome,
  PaymentMethod,
} from '@academyos/enums';

export type PaymentEventDocument = PaymentEvent & Document;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class PaymentEvent {
  @Prop({ type: String, enum: Object.values(BillingGatewayKey), required: true })
  provider: BillingGatewayKey;

  @Prop({ type: String, enum: Object.values(PaymentEventChannel), required: true })
  channel: PaymentEventChannel;

  @Prop({ type: Boolean, required: true })
  verified: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Payment', default: null })
  payment: Types.ObjectId | null;

  @Prop({ type: String, default: null })
  providerTransactionId: string | null;

  @Prop({ type: String, default: null })
  status: string | null;

  @Prop({ type: Number, default: null })
  totalMinor: number | null;

  @Prop({ type: String, default: null })
  currency: string | null;

  @Prop({ type: String, enum: [...Object.values(PaymentMethod), null], default: null })
  method: PaymentMethod | null;

  @Prop({ type: String, default: null })
  message: string | null;

  @Prop({ type: Object, default: null })
  raw: unknown;

  @Prop({ type: String, default: null })
  ip: string | null;

  @Prop({ type: String, enum: [...Object.values(PaymentEventOutcome), null], default: null })
  outcome: PaymentEventOutcome | null;

  @Prop({ type: Date, default: null })
  expiresAt: Date | null;

  createdAt?: Date;
}

export const PaymentEventSchema = SchemaFactory.createForClass(PaymentEvent);

PaymentEventSchema.index({ payment: 1, createdAt: 1 });
PaymentEventSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const rejectedEventExpiry = (): Date => new Date(Date.now() + PAYMENT_EVENT_REJECTED_TTL_SEC * 1000);
