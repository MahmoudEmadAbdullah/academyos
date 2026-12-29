import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { NotificationRecipientType, NotificationType, NotificationUrgency } from '@academyos/enums';

export type NotificationDocument = HydratedDocument<Notification>;

@Schema({ timestamps: { createdAt: true, updatedAt: false }, collection: 'notifications' })
export class Notification {
  @Prop({ type: String, enum: NotificationRecipientType, required: true })
  recipientType: NotificationRecipientType;

  @Prop({ type: Types.ObjectId, required: true })
  recipient: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Platform', default: null })
  platform: Types.ObjectId | null;

  @Prop({ type: String, enum: NotificationType, required: true })
  type: NotificationType;

  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  params: Record<string, string | number | boolean>;

  @Prop({ type: String, default: null })
  link: string | null;

  @Prop({ type: String, default: null })
  requiredAction: string | null;

  @Prop({ type: String, enum: NotificationUrgency, default: NotificationUrgency.NORMAL })
  urgency: NotificationUrgency;

  @Prop({ type: String, default: null })
  dedupeKey: string | null;

  @Prop({ type: Number, default: 1 })
  count: number;

  @Prop({ type: Date, default: null })
  readAt: Date | null;

  @Prop({ type: Date, required: true })
  expireAt: Date;

  createdAt?: Date;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);

NotificationSchema.index({ recipientType: 1, recipient: 1, platform: 1, _id: -1 });
NotificationSchema.index({ recipientType: 1, recipient: 1, platform: 1 }, { partialFilterExpression: { readAt: null }, name: 'unread' });
NotificationSchema.index({ dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } });
NotificationSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });
