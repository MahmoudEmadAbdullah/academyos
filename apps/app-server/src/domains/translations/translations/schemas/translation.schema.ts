import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { SUPPORTED_LOCALES } from 'src/shared/constants';
import { TranslationResourceType, TranslationSource } from '@academyos/enums';

export type TranslationDocument = Translation & Document;

@Schema({ _id: false })
export class TranslationField {
  @Prop({ required: true }) path: string;
  @Prop({ required: true }) value: string;
  @Prop({ required: true }) digest: string;
  @Prop({ type: String, enum: Object.values(TranslationSource), required: true }) source: TranslationSource;
}
const TranslationFieldSchema = SchemaFactory.createForClass(TranslationField);

@Schema({ timestamps: true })
export class Translation {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, enum: SUPPORTED_LOCALES, required: true })
  locale: string;

  @Prop({ required: true })
  key: string;

  @Prop({ type: String, enum: Object.values(TranslationResourceType), required: true })
  type: TranslationResourceType;

  @Prop({ type: [TranslationFieldSchema], default: [] })
  fields: TranslationField[];

  createdAt?: Date;
  updatedAt?: Date;
}

export const TranslationSchema = SchemaFactory.createForClass(Translation);

TranslationSchema.index({ platform: 1, locale: 1, key: 1 }, { unique: true });
