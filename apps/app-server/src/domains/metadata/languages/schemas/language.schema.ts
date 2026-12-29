import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';

export type LanguageDocument = Language & Document;

@Schema({ timestamps: true })
export class Language {
  scid: string;

  @Prop({ required: true, lowercase: true, trim: true })
  code: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  nativeName: string;

  @Prop({ default: false })
  rtl: boolean;

  @Prop({ default: true })
  active: boolean;

  @Prop({ default: 9999 })
  displayOrder: number;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const LanguageSchema = SchemaFactory.createForClass(Language);

LanguageSchema.plugin(scidPlugin, { type: ScidType.Language });
LanguageSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
LanguageSchema.index({ displayOrder: 1 });
