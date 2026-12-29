import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ImpersonationGrantDocument = ImpersonationGrant & Document;

@Schema({ timestamps: true })
export class ImpersonationGrant {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  admin: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  owner: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true, index: true })
  platform: Types.ObjectId;

  @Prop({ type: String, required: true })
  subdomain: string;

  @Prop({ type: String, required: true })
  reason: string;

  @Prop({ type: String, required: true, unique: true })
  codeHash: string;

  @Prop({ type: Date, required: true })
  expiresAt: Date;

  @Prop({ type: Date, default: null })
  redeemedAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'AuthSession', default: null })
  session: Types.ObjectId | null;

  @Prop({ type: String, default: null })
  ip: string | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ImpersonationGrantSchema = SchemaFactory.createForClass(ImpersonationGrant);
