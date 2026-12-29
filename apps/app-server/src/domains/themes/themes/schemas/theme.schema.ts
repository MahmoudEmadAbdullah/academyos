import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { ThemeStatus } from '@academyos/enums';

export type ThemeDocument = Theme & Document;

@Schema({ timestamps: true })
export class Theme {
  scid: string;

  @Prop({ required: true, lowercase: true, trim: true })
  key: string;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ type: String, default: null })
  description: string | null;

  @Prop({ type: String, default: null })
  nameEn: string | null;

  @Prop({ type: String, default: null })
  descriptionEn: string | null;

  @Prop({ type: [{ _id: false, ar: { type: String, required: true }, en: { type: String, required: true } }], default: undefined })
  tags?: { ar: string; en: string }[];

  @Prop({ type: Date, default: undefined })
  showcaseFilledAt?: Date;

  @Prop({ type: String, default: null })
  demoUrl: string | null;

  @Prop({ type: Types.ObjectId, ref: 'Media', default: null })
  preview: Types.ObjectId | null;

  @Prop({ type: String, default: null })
  previewImage: string | null;

  @Prop({ type: String, default: null })
  cover: string | null;

  @Prop({ type: String, default: null })
  coverEn: string | null;

  @Prop({ default: false })
  hidden: boolean;

  @Prop({ type: String, enum: Object.values(ThemeStatus), default: ThemeStatus.DRAFT })
  status: ThemeStatus;

  @Prop({ default: false })
  isDefault: boolean;

  @Prop({ type: Types.ObjectId, ref: 'ThemeVersion', default: null })
  latestVersion: Types.ObjectId | null;

  @Prop({ type: Number })
  installsCount?: number;

  @Prop({ type: Number, default: 0 })
  ratingAverage: number;

  @Prop({ type: Number, default: 0 })
  ratingCount: number;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ThemeSchema = SchemaFactory.createForClass(Theme);

ThemeSchema.plugin(scidPlugin, { type: ScidType.Theme });
ThemeSchema.index({ key: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
ThemeSchema.index({ status: 1, deleted: 1 });
ThemeSchema.index({ isDefault: 1 }, { partialFilterExpression: { isDefault: true, deleted: false } });
