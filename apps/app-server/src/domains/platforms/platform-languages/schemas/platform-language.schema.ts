import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';

export type PlatformLanguageDocument = PlatformLanguage & Document;

@Schema({ timestamps: true })
export class PlatformLanguage {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Language', required: true })
  language: Types.ObjectId;

  @Prop({ required: true, lowercase: true })
  locale: string;

  @Prop({ default: false })
  isDefault: boolean;

  @Prop({ default: true })
  published: boolean;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PlatformLanguageSchema = SchemaFactory.createForClass(PlatformLanguage);

PlatformLanguageSchema.plugin(scidPlugin, { type: ScidType.PlatformLanguage });
PlatformLanguageSchema.index({ platform: 1, locale: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
PlatformLanguageSchema.index({ platform: 1, isDefault: 1, deleted: 1 });
