import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { OfferScope, OrderStatus, PaymentProviderKey } from '@academyos/enums';

export type OrderDocument = Order & Document;

@Schema({ _id: false })
export class OrderSnapshot {
  @Prop({ required: true }) title: string;
  @Prop({ type: String, enum: Object.values(OfferScope), required: true }) scope: OfferScope;
  @Prop({ type: Types.ObjectId, ref: 'Course', default: null }) course: Types.ObjectId | null;
  @Prop({ type: String, default: null }) courseTitle: string | null;
  @Prop({ type: [{ type: Types.ObjectId, ref: 'Course' }], default: [] }) courses: Types.ObjectId[];
  @Prop({ type: [String], default: [] }) courseTitles: string[];
  @Prop({ type: Number, default: null }) durationDays: number | null;
  @Prop({ type: Number, required: true }) amountMinor: number;
  @Prop({ required: true, uppercase: true }) currency: string;
  @Prop({ type: String, default: null }) couponCode: string | null;
  @Prop({ type: Number, default: 0 }) discountMinor: number;
  @Prop({ type: Number, default: null }) listPriceMinor: number | null;
  @Prop({ type: Types.ObjectId, ref: 'BlogPost', default: null }) sourcePost: Types.ObjectId | null;
}
const OrderSnapshotSchema = SchemaFactory.createForClass(OrderSnapshot);

@Schema({ _id: false })
export class OrderEvent {
  @Prop({ type: Date, default: () => new Date() }) at: Date;
  @Prop({ required: true }) kind: string;
  @Prop({ type: String, default: null }) note: string | null;
  @Prop({ type: Types.ObjectId, ref: 'User', default: null }) by: Types.ObjectId | null;
}
const OrderEventSchema = SchemaFactory.createForClass(OrderEvent);

@Schema({ timestamps: true })
export class Order {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ required: true, uppercase: true })
  code: string;

  @Prop({ type: Types.ObjectId, ref: 'Offer', required: true })
  offer: Types.ObjectId;

  @Prop({ type: OrderSnapshotSchema, required: true })
  snapshot: OrderSnapshot;

  @Prop({ type: Types.ObjectId, ref: 'Coupon', default: null })
  coupon: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'PaymentInstallation', required: true })
  installation: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(PaymentProviderKey), required: true })
  provider: PaymentProviderKey;

  @Prop({ type: String, enum: Object.values(OrderStatus), default: OrderStatus.PENDING })
  status: OrderStatus;

  @Prop({ type: Date, required: true })
  expiresAt: Date;

  @Prop({ type: Date, default: null })
  paidAt: Date | null;

  @Prop({ type: String, default: null })
  providerRef: string | null;

  @Prop({ type: [String], default: [] })
  processedTransactions: string[];

  @Prop({ type: [OrderEventSchema], default: [] })
  events: OrderEvent[];

  @Prop({ type: String, default: null })
  rejectionReason: string | null;

  @Prop({ type: String, default: null })
  refundReason: string | null;

  @Prop({ type: Types.ObjectId, ref: 'Entitlement', default: null })
  entitlement: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);

OrderSchema.plugin(scidPlugin, { type: ScidType.Order });
OrderSchema.index({ platform: 1, code: 1 }, { unique: true });
OrderSchema.index({ platform: 1, status: 1, createdAt: -1 });
OrderSchema.index({ platform: 1, platformAccount: 1, createdAt: -1 });
OrderSchema.index({ coupon: 1, platformAccount: 1 }, { sparse: true });
OrderSchema.index({ platform: 1, 'snapshot.sourcePost': 1, paidAt: -1 }, { partialFilterExpression: { 'snapshot.sourcePost': { $type: 'objectId' } } });
