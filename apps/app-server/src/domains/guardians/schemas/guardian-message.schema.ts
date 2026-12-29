import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { GuardianChannel, GuardianMessageKind, GuardianMessageStatus } from '@academyos/enums';

export type GuardianMessageDocument = GuardianMessage & Document;

@Schema({ timestamps: true })
export class GuardianMessage {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(GuardianMessageKind), required: true })
  kind: GuardianMessageKind;

  @Prop({ type: String, required: true })
  dedupeKey: string;

  @Prop({ type: String, enum: [...Object.values(GuardianChannel), null], default: null })
  channel: GuardianChannel | null;

  @Prop({ type: String, enum: Object.values(GuardianMessageStatus), default: GuardianMessageStatus.SKIPPED })
  status: GuardianMessageStatus;

  @Prop({ type: String, default: null })
  providerId: string | null;

  @Prop({ type: String, default: null })
  error: string | null;

  @Prop({ type: Date, default: null })
  statusAt: Date | null;

  createdAt?: Date;
}

export const GuardianMessageSchema = SchemaFactory.createForClass(GuardianMessage);

GuardianMessageSchema.index({ dedupeKey: 1 }, { unique: true });
GuardianMessageSchema.index({ platform: 1, createdAt: -1 });
GuardianMessageSchema.index({ providerId: 1 }, { sparse: true });
