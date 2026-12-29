import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { Document, Types } from 'mongoose';
import { UtmInfo } from 'src/shared/types/utm-info.type';
import { AuthProvider, Gender, Language, UserRole } from '@academyos/enums';

export type UserDocument = User & Document;

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_, ret: any) => {
      delete ret.password;
      return ret;
    },
  },
  toObject: {
    virtuals: true,
    transform: (_, ret: any) => {
      delete ret.password;
      return ret;
    },
  },
})
export class User {
  scid: string;

  @Prop({ required: true })
  fullname: string;

  @Prop({ type: String, enum: UserRole, default: UserRole.USER })
  role: UserRole;

  @Prop({ required: true, select: false })
  password: string;

  @Prop({ type: String, default: null })
  phone?: string | null;

  @Prop({ type: String, default: null })
  email?: string | null;

  @Prop({ default: '1727086271520-274630372.webp' })
  avatar: string;

  @Prop({ type: Date, required: true })
  dateOfBirth: Date;

  @Prop({ type: String, enum: Gender, required: true })
  gender: Gender;

  @Prop({ type: Types.ObjectId, ref: 'Country', default: null })
  country?: Types.ObjectId | null;

  @Prop({ default: false })
  blocked?: boolean;

  @Prop()
  blockedReason?: string;

  @Prop({ default: false })
  phoneVerified: boolean;

  @Prop({ default: false })
  emailVerified: boolean;

  @Prop({ default: false })
  activated: boolean;

  @Prop({ default: false })
  deleted: boolean;

  @Prop({ default: false })
  internal: boolean;

  @Prop({ type: String, enum: AuthProvider, default: null })
  provider?: AuthProvider | null;

  @Prop({ type: String, default: null, sparse: true })
  providerId?: string | null;

  @Prop({ type: String, default: null })
  fcmToken?: string | null;

  @Prop({ type: Date, default: Date.now })
  lastSeen?: Date;

  @Prop({ type: String, enum: Language, default: Language.AR })
  language: Language;

  @Prop({ default: false })
  welcomeMessageSent: boolean;

  @Prop({ type: Types.ObjectId, ref: 'AdminRole', default: null })
  adminRole: Types.ObjectId;

  @Prop({ type: Number, default: null })
  platformLimit?: number | null;

  @Prop({
    type: {
      utm_source: { type: String, default: null },
      utm_medium: { type: String, default: null },
      utm_campaign: { type: String, default: null },
      utm_content: { type: String, default: null },
      utm_term: { type: String, default: null },
      utm_adset: { type: String, default: null },
    },
    _id: false,
    default: null,
  })
  utm?: UtmInfo | null;

  @Prop({ type: String, default: null })
  register_source?: string | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.plugin(scidPlugin, { type: ScidType.User });

UserSchema.index(
  { phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: 'string' }, deleted: false } },
);
UserSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' }, deleted: false } },
);
