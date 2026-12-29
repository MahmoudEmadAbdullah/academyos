import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';
import { CourseCatalogPreset } from '@academyos/enums';

export type CourseCatalogSettingsDocument = CourseCatalogSettings & Document;

interface LevelLabel {
  ar: string;
  en: string;
}

const LEVEL_LABEL = new MongooseSchema<LevelLabel>({ ar: { type: String, default: '' }, en: { type: String, default: '' } }, { _id: false });

@Schema({ timestamps: true, collection: 'coursecatalogsettings' })
export class CourseCatalogSettings {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(CourseCatalogPreset), default: CourseCatalogPreset.NONE })
  preset: CourseCatalogPreset;

  @Prop({ type: LEVEL_LABEL, default: null })
  levelOne: LevelLabel | null;

  @Prop({ type: LEVEL_LABEL, default: null })
  levelTwo: LevelLabel | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CourseCatalogSettingsSchema = SchemaFactory.createForClass(CourseCatalogSettings);

CourseCatalogSettingsSchema.index({ platform: 1 }, { unique: true });
