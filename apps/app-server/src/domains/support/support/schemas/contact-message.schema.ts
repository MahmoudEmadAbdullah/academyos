import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { SUPPORTED_LOCALES, type SupportedLocale } from 'src/shared/constants';
import { CONTACT_MESSAGE_STATUSES, ContactMessageStatus } from '@academyos/constants';

export type ContactMessageDocument = HydratedDocument<ContactMessage>;

@Schema({ timestamps: true, collection: 'contact_messages' })
export class ContactMessage {
  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, required: true, lowercase: true, trim: true })
  email: string;

  @Prop({ type: String, required: true })
  phone: string;

  @Prop({ type: String, required: true })
  message: string;

  @Prop({ type: String, enum: CONTACT_MESSAGE_STATUSES, default: 'new' })
  status: ContactMessageStatus;

  @Prop({ type: String, enum: SUPPORTED_LOCALES, default: 'ar' })
  locale: SupportedLocale;

  @Prop({ type: String, default: null, select: false })
  ipHash: string | null;

  @Prop({ type: String, default: null })
  note: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  handledBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  handledAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ContactMessageSchema = SchemaFactory.createForClass(ContactMessage);
ContactMessageSchema.index({ status: 1, createdAt: -1 });
ContactMessageSchema.index({ createdAt: -1 });
ContactMessageSchema.index({ email: 1, createdAt: -1 });
ContactMessageSchema.index({ ipHash: 1, createdAt: -1 });
