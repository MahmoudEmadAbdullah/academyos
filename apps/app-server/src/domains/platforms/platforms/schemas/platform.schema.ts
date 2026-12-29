import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { PlatformStatus } from '@academyos/enums';

export type PlatformDocument = Platform & Document;

@Schema({ _id: false })
class PlatformSettings {
  @Prop({ type: Types.ObjectId, ref: 'Country', default: null })
  country: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Currency', default: null })
  currency: Types.ObjectId | null;
}
const PlatformSettingsSchema = SchemaFactory.createForClass(PlatformSettings);

@Schema({ _id: false })
class PreviousSubdomain {
  @Prop({ required: true }) subdomain: string;
  @Prop({ required: true }) releasedAt: Date;
}
const PreviousSubdomainSchema = SchemaFactory.createForClass(PreviousSubdomain);

@Schema({
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Platform {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  owner: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, lowercase: true, trim: true })
  subdomain: string;

  @Prop({ type: Date, default: null })
  subdomainChangedAt: Date | null;

  @Prop({ type: [PreviousSubdomainSchema], default: [] })
  previousSubdomains: PreviousSubdomain[];

  @Prop({ type: Types.ObjectId, ref: 'Media', default: null })
  logo: Types.ObjectId | null;

  @Prop({ type: String, default: null, trim: true })
  description: string | null;

  @Prop({ type: String, enum: Object.values(PlatformStatus), default: PlatformStatus.ACTIVE })
  status: PlatformStatus;

  @Prop({ type: PlatformSettingsSchema, default: () => ({}) })
  settings: PlatformSettings;

  @Prop({ default: false })
  deleted: boolean;

  @Prop({ default: false })
  internal: boolean;

  @Prop({ type: [String], default: [] })
  disabledFeatures: string[];

  createdAt?: Date;
  updatedAt?: Date;
}

export const PlatformSchema = SchemaFactory.createForClass(Platform);

PlatformSchema.plugin(scidPlugin, { type: ScidType.Platform });
PlatformSchema.index({ subdomain: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
PlatformSchema.index({ owner: 1, deleted: 1 });
PlatformSchema.index({ 'previousSubdomains.subdomain': 1 });

PlatformSchema.virtual('url').get(function (this: Platform) {
  const template =
    process.env.PLATFORM_URL_TEMPLATE ||
    `https://{subdomain}.${process.env.MAIN_PLATFORM_DOMAIN || 'academyos.example'}`;

  return template.replace('{subdomain}', this.subdomain);
});
