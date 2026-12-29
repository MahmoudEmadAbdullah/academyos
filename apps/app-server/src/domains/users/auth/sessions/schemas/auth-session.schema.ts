import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import {
  ClientType,
  DevicePlatform,
  RefreshTransport,
  SessionRevokeReason,
  SessionSubject,
} from '@academyos/enums';

export type AuthSessionDocument = AuthSession & Document;

@Schema({ timestamps: true })
export class AuthSession {
  @Prop({ type: String, enum: Object.values(SessionSubject), required: true })
  subjectType: SessionSubject;

  @Prop({ type: Types.ObjectId, required: true, index: true })
  subject: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', default: null })
  platformAccount?: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  impersonator?: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Platform', default: null })
  impersonatedPlatform?: Types.ObjectId | null;

  @Prop({ type: String, enum: Object.values(ClientType), required: true })
  client: ClientType;

  @Prop({ type: String, default: null })
  deviceId?: string | null;

  @Prop({ type: String, default: null })
  deviceName?: string | null;

  @Prop({ type: String, enum: [...Object.values(DevicePlatform), null], default: null })
  platform?: DevicePlatform | null;

  @Prop({ type: String, default: null })
  appVersion?: string | null;

  @Prop({ type: String, enum: Object.values(RefreshTransport), required: true })
  refreshTransport: RefreshTransport;

  @Prop({ type: String, default: null })
  ip?: string | null;

  @Prop({ type: String, default: null })
  userAgent?: string | null;

  @Prop({ type: String, required: true })
  refreshTokenHash: string;

  @Prop({ type: String, default: null })
  previousTokenHash?: string | null;

  @Prop({ type: Date, default: null })
  rotatedAt?: Date | null;

  @Prop({ type: Number, default: 0 })
  generation: number;

  @Prop({ type: Date, default: Date.now })
  lastUsedAt: Date;

  @Prop({ type: Date, default: Date.now })
  lastAuthAt: Date;

  @Prop({ type: Date, required: true })
  idleExpiresAt: Date;

  @Prop({ type: Date, required: true })
  absoluteExpiresAt: Date;

  @Prop({ type: Date, default: null })
  revokedAt?: Date | null;

  @Prop({
    type: String,
    enum: [...Object.values(SessionRevokeReason), null],
    default: null,
  })
  revokedReason?: SessionRevokeReason | null;

  @Prop({ type: Date, required: true })
  purgeAt: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AuthSessionSchema = SchemaFactory.createForClass(AuthSession);

AuthSessionSchema.index({ refreshTokenHash: 1 }, { unique: true });
AuthSessionSchema.index({ previousTokenHash: 1 }, { sparse: true });
AuthSessionSchema.index({ subject: 1, subjectType: 1, revokedAt: 1 });
AuthSessionSchema.index({ subject: 1, deviceId: 1 }, { sparse: true });
AuthSessionSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });
