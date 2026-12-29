import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { OTP_TTL_SEC } from 'src/shared/constants';
import { IdentifierType, OtpPurpose } from '@academyos/enums';

export type OtpDocument = Otp & Document;

@Schema({ timestamps: true })
export class Otp {
  @Prop({ type: String, enum: IdentifierType, required: true })
  type: IdentifierType;

  @Prop({ type: String, required: true })
  identifier: string;

  @Prop({ type: String, enum: OtpPurpose, required: true })
  purpose: OtpPurpose;

  @Prop({ type: Types.ObjectId, ref: 'Platform', default: null })
  platform?: Types.ObjectId | null;

  @Prop({ type: String, required: true })
  code: string;

  @Prop({ type: Types.ObjectId, ref: 'Country', default: null })
  country?: Types.ObjectId | null;

  @Prop({ type: Number, default: 1 })
  sendCount: number;

  @Prop({ type: Number, default: 0 })
  verifyAttempts: number;

  @Prop({ type: Date, default: null })
  verifiedAt: Date | null;

  @Prop({ type: Date, default: null })
  usedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const OtpSchema = SchemaFactory.createForClass(Otp);

OtpSchema.index({ type: 1, identifier: 1, purpose: 1, platform: 1 });
OtpSchema.index({ createdAt: 1 }, { expireAfterSeconds: OTP_TTL_SEC });
