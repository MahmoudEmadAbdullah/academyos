import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import {
  CRM_CONTACT_SOURCES,
  CUSTOMER_SEGMENTS,
  CrmContactSource,
  HEARD_FROM_OPTIONS,
  STUDENT_BANDS,
} from '@academyos/constants';

export type CrmContactDocument = HydratedDocument<CrmContact>;

@Schema({ _id: false })
export class CrmChange {
  @Prop({ type: Date, required: true })
  at: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  by: Types.ObjectId | null;

  @Prop({ type: String, required: true })
  field: string;

  @Prop({ type: String, default: null })
  from: string | null;

  @Prop({ type: String, default: null })
  to: string | null;

  @Prop({ type: String, default: null })
  reason: string | null;
}
export const CrmChangeSchema = SchemaFactory.createForClass(CrmChange);

@Schema({ _id: false })
export class CrmQualification {
  @Prop({ type: String, enum: [...CUSTOMER_SEGMENTS, null], default: null })
  segment: string | null;

  @Prop({ type: String, enum: [...STUDENT_BANDS, null], default: null })
  students: string | null;

  @Prop({ type: String, default: null })
  problem: string | null;

  @Prop({ type: Boolean, default: null })
  decisionMaker: boolean | null;
}
export const CrmQualificationSchema = SchemaFactory.createForClass(CrmQualification);

@Schema({ _id: false })
export class CrmSourceDetail {
  @Prop({ type: String, enum: [...HEARD_FROM_OPTIONS, null], default: null })
  heardFrom: string | null;

  @Prop({ type: String, default: null })
  campaign: string | null;

  @Prop({ type: String, default: null })
  medium: string | null;

  @Prop({ type: String, default: null })
  referral: string | null;

  @Prop({ type: Types.ObjectId, ref: 'ContactMessage', default: null })
  contactMessage: Types.ObjectId | null;
}
export const CrmSourceDetailSchema = SchemaFactory.createForClass(CrmSourceDetail);

@Schema({ timestamps: true, collection: 'crm_contacts' })
export class CrmContact {
  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  user: Types.ObjectId | null;

  @Prop({ type: String, default: '' })
  name: string;

  @Prop({ type: String, default: null })
  phone: string | null;

  @Prop({ type: String, default: null })
  email: string | null;

  @Prop({ type: String, enum: CRM_CONTACT_SOURCES, required: true })
  source: CrmContactSource;

  @Prop({ type: CrmSourceDetailSchema, default: () => ({}) })
  sourceDetail: CrmSourceDetail;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  owner: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  assignedAt: Date | null;

  @Prop({ type: Date, default: null })
  firstTouchAt: Date | null;

  @Prop({ type: Date, default: null })
  lastTouchAt: Date | null;

  @Prop({ type: Date, default: null })
  lastReachedAt: Date | null;

  @Prop({ type: Date, default: null })
  nextTaskAt: Date | null;

  @Prop({ type: Date, default: null })
  slaDueAt: Date | null;

  @Prop({ type: Date, default: null })
  slaBreachedAt: Date | null;

  @Prop({ type: Date, default: null })
  waitingSince: Date | null;

  @Prop({ type: Date, default: null })
  waitingDueAt: Date | null;

  @Prop({ type: CrmQualificationSchema, default: () => ({}) })
  qualification: CrmQualification;

  @Prop({ type: String, default: '' })
  notes: string;

  @Prop({ type: Boolean, default: false })
  archived: boolean;

  @Prop({ type: Types.ObjectId, ref: 'CrmContact', default: null })
  mergedInto: Types.ObjectId | null;

  @Prop({ type: Boolean, default: false })
  internal: boolean;

  @Prop({ type: [CrmChangeSchema], default: [] })
  history: CrmChange[];

  createdAt?: Date;
  updatedAt?: Date;
}

export const CrmContactSchema = SchemaFactory.createForClass(CrmContact);

const LIVE = { archived: false, mergedInto: null };
CrmContactSchema.index({ user: 1 }, { unique: true, partialFilterExpression: { user: { $type: 'objectId' } } });
CrmContactSchema.index({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: 'string' }, ...LIVE } });
CrmContactSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' }, ...LIVE } });
CrmContactSchema.index({ owner: 1, archived: 1, nextTaskAt: 1 });
CrmContactSchema.index({ owner: 1, createdAt: -1 });
CrmContactSchema.index({ slaDueAt: 1, firstTouchAt: 1, slaBreachedAt: 1 });
CrmContactSchema.index({ waitingSince: 1, waitingDueAt: 1 }, { partialFilterExpression: { waitingSince: { $type: 'date' } } });
CrmContactSchema.index({ createdAt: -1 });
