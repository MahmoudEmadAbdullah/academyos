import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { Document, Types } from 'mongoose';
import { Image, ImageSchema } from './image.schema';

export type CountryDocument = Country & Document;

@Schema({
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Country {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Currency', default: null })
  currency?: Types.ObjectId | null;

  @Prop({ required: true, unique: true })
  name: string;

  @Prop({ type: ImageSchema, default: () => ({}) })
  image: Image;

  @Prop({ required: true, unique: true, uppercase: true })
  code: string;

  @Prop()
  continent?: string;

  @Prop()
  capital?: string;

  @Prop()
  phonekey?: string;

  @Prop({ default: true })
  active: boolean;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CountrySchema = SchemaFactory.createForClass(Country);

CountrySchema.plugin(scidPlugin, { type: ScidType.Country });
