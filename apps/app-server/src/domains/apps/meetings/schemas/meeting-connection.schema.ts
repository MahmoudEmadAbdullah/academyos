import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { SealedSecret } from 'src/shared/utils/secret-box.util';
import { MeetingConnectionStatus, MeetingProvider } from '@academyos/enums';

export type MeetingConnectionDocument = MeetingConnection & Document;

@Schema({ timestamps: true })
export class MeetingConnection {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(MeetingProvider), required: true })
  provider: MeetingProvider;

  @Prop({ type: String, required: true })
  externalUserId: string;

  @Prop({ type: String, default: null })
  email: string | null;

  @Prop({ type: String, default: null })
  displayName: string | null;

  @Prop({ type: Boolean, default: null })
  freeTier: boolean | null;

  @Prop({ type: Object, required: true })
  accessToken: SealedSecret;

  @Prop({ type: Date, required: true })
  accessExpiresAt: Date;

  @Prop({ type: Object, required: true })
  refreshToken: SealedSecret;

  @Prop({ type: String, enum: Object.values(MeetingConnectionStatus), default: MeetingConnectionStatus.CONNECTED })
  status: MeetingConnectionStatus;

  @Prop({ type: String, default: null })
  lastError: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  connectedBy: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const MeetingConnectionSchema = SchemaFactory.createForClass(MeetingConnection);

MeetingConnectionSchema.index({ platform: 1, provider: 1 }, { unique: true });
MeetingConnectionSchema.index({ provider: 1, externalUserId: 1 });
