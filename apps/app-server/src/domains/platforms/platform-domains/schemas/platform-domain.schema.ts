import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { DOMAIN_PENDING_TTL_SEC } from 'src/shared/constants';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';

export type PlatformDomainDocument = PlatformDomain & Document;

@Schema({ timestamps: true })
export class PlatformDomain {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ required: true, lowercase: true, trim: true })
  domain: string;

  @Prop({ required: true })
  verificationCode: string;

  @Prop({ default: false }) verified: boolean;
  @Prop({ type: Date, default: null }) verifiedAt: Date | null;

  @Prop({ default: false }) enabled: boolean;
  @Prop({ default: false }) primary: boolean;
  @Prop({ default: false }) www: boolean;

  @Prop({ default: false }) ssl: boolean;
  @Prop({ type: Date, default: null }) sslIssuedAt: Date | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PlatformDomainSchema = SchemaFactory.createForClass(PlatformDomain);

PlatformDomainSchema.plugin(scidPlugin, { type: ScidType.PlatformDomain });
PlatformDomainSchema.index({ domain: 1 }, { unique: true, partialFilterExpression: { deleted: false, verified: true } });
PlatformDomainSchema.index({ platform: 1, deleted: 1 });
PlatformDomainSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: DOMAIN_PENDING_TTL_SEC, partialFilterExpression: { verified: false } },
);
