import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { Gender, Language } from '@academyos/enums';

export type AccountDocument = Account & Document;

@Schema({ timestamps: true })
export class Account {
  scid: string;

  @Prop({ type: String, default: null, lowercase: true, trim: true })
  email: string | null;

  @Prop({ default: false })
  emailVerified: boolean;

  @Prop({ type: String, default: null })
  phone: string | null;

  @Prop({ default: false })
  phoneVerified: boolean;

  @Prop({ required: true, trim: true })
  fullname: string;

  @Prop({ type: Date, default: null })
  dateOfBirth: Date | null;

  @Prop({ type: String, enum: Gender, default: null })
  gender: Gender | null;

  @Prop({ type: Types.ObjectId, ref: 'Media', default: null })
  avatar: Types.ObjectId | null;

  @Prop({ type: String, enum: Language, default: Language.AR })
  language: Language;

  @Prop({ default: false })
  blocked: boolean;

  @Prop({ type: String, default: null })
  blockedReason: string | null;

  @Prop({ default: false })
  deleted: boolean;

  @Prop({ type: Date, default: null })
  lastSeenAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AccountSchema = SchemaFactory.createForClass(Account);

AccountSchema.plugin(scidPlugin, { type: ScidType.Account });

AccountSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' }, deleted: false } },
);
AccountSchema.index(
  { phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: 'string' }, deleted: false } },
);
AccountSchema.index({ email: 1, deleted: 1 });
AccountSchema.index({ phone: 1, deleted: 1 });
