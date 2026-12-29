import { SUPPORTED_LOCALES } from 'src/shared/constants';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import {
  GuardianConsentBy,
  GuardianRelation,
  PlatformAccountSource,
  PlatformAccountStatus,
} from '@academyos/enums';

export type PlatformAccountDocument = PlatformAccount & Document;

@Schema({ timestamps: true })
export class PlatformAccount {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Account', required: true })
  account: Types.ObjectId;

  @Prop({
    type: String,
    enum: Object.values(PlatformAccountStatus),
    default: PlatformAccountStatus.ACTIVE,
  })
  status: PlatformAccountStatus;

  @Prop({ type: String, default: null, trim: true })
  displayName: string | null;

  @Prop({ type: String, default: null })
  phone: string | null;

  @Prop({ type: Types.ObjectId, ref: 'Media', default: null })
  avatar: Types.ObjectId | null;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'StudentGroup' }], default: [] })
  groups: Types.ObjectId[];

  @Prop({ type: String, default: null })
  notes: string | null;

  @Prop({ type: String, enum: [...SUPPORTED_LOCALES, null], default: null })
  locale: string | null;

  @Prop({ type: { enabled: Boolean, version: Number }, _id: false, default: () => ({ enabled: false, version: 0 }) })
  profileShare: { enabled: boolean; version: number };

  @Prop({
    type: { name: String, relation: String, phone: String, email: String, consentAt: Date, consentBy: String, optOutAt: Date },
    _id: false,
    default: null,
  })
  guardian: {
    name: string | null;
    relation?: GuardianRelation | null;
    phone: string | null;
    email: string | null;
    consentAt: Date | null;
    consentBy: GuardianConsentBy | null;
    optOutAt: Date | null;
  } | null;

  @Prop({ type: String, default: null })
  studentCode: string | null;

  @Prop({ type: Number, default: 0 })
  cardVersion: number;

  @Prop({ type: Date, default: Date.now })
  joinedAt: Date;

  @Prop({ type: String, enum: Object.values(PlatformAccountSource), default: null })
  source: PlatformAccountSource | null;

  @Prop({ type: Date, default: null })
  lastSeenAt: Date | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PlatformAccountSchema = SchemaFactory.createForClass(PlatformAccount);

PlatformAccountSchema.plugin(scidPlugin, { type: ScidType.PlatformAccount });

PlatformAccountSchema.index(
  { platform: 1, account: 1 },
  { unique: true, partialFilterExpression: { deleted: false } },
);
PlatformAccountSchema.index({ platform: 1, status: 1, deleted: 1 });
PlatformAccountSchema.index({ account: 1, deleted: 1 });
PlatformAccountSchema.index({ platform: 1, groups: 1, deleted: 1 });
PlatformAccountSchema.index({ 'guardian.phone': 1 }, { sparse: true });
PlatformAccountSchema.index(
  { platform: 1, studentCode: 1 },
  { unique: true, partialFilterExpression: { studentCode: { $type: 'string' } } },
);
