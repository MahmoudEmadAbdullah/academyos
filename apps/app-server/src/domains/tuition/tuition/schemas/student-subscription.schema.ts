import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { EntitlementScope, StudentSubscriptionBilling } from '@academyos/enums';

export type StudentSubscriptionDocument = StudentSubscription & Document;

@Schema({ _id: false })
export class SubscriptionInstallment {
  @Prop({ type: String, required: true })
  dueOn: string;

  @Prop({ type: Number, required: true, min: 1 })
  amountMinor: number;
}
const SubscriptionInstallmentSchema = SchemaFactory.createForClass(SubscriptionInstallment);

@Schema({ _id: false })
export class SubscriptionFreeze {
  @Prop({ type: String, required: true })
  from: string;

  @Prop({ type: String, required: true })
  until: string;

  @Prop({ type: String, required: true })
  reason: string;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  by: Types.ObjectId | null;

  @Prop({ type: Date, default: Date.now })
  at: Date;
}
const SubscriptionFreezeSchema = SchemaFactory.createForClass(SubscriptionFreeze);

@Schema({ timestamps: true, collection: 'student_subscriptions' })
export class StudentSubscription {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  student: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  title: string;

  @Prop({ type: String, enum: Object.values(StudentSubscriptionBilling), required: true })
  billing: StudentSubscriptionBilling;

  @Prop({ type: String, enum: Object.values(EntitlementScope), default: EntitlementScope.COURSES })
  scope: EntitlementScope;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Course' }], default: [] })
  courses: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'StudentGroup', default: null })
  group: Types.ObjectId | null;

  @Prop({ type: Number, default: 0, min: 0 })
  priceMinor: number;

  @Prop({ type: String, required: true, uppercase: true })
  currency: string;

  @Prop({ type: Number, default: 0, min: 0, max: 100 })
  discountPercent: number;

  @Prop({ type: String, default: null })
  discountReason: string | null;

  @Prop({ type: [SubscriptionInstallmentSchema], default: [] })
  installments: SubscriptionInstallment[];

  @Prop({ type: String, required: true })
  startsOn: string;

  @Prop({ type: String, default: null })
  endsOn: string | null;

  @Prop({ type: [SubscriptionFreezeSchema], default: [] })
  freezes: SubscriptionFreeze[];

  @Prop({ type: Date, default: null })
  cancelledAt: Date | null;

  @Prop({ type: String, default: null })
  cancelReason: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  cancelledBy: Types.ObjectId | null;

  @Prop({ type: String, default: null })
  note: string | null;

  @Prop({ type: Types.ObjectId, ref: 'Entitlement', default: null })
  entitlement: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const StudentSubscriptionSchema = SchemaFactory.createForClass(StudentSubscription);
StudentSubscriptionSchema.index({ platform: 1, student: 1, createdAt: -1 });
StudentSubscriptionSchema.index({ platform: 1, billing: 1, cancelledAt: 1 });
StudentSubscriptionSchema.index({ platform: 1, group: 1, student: 1 });
