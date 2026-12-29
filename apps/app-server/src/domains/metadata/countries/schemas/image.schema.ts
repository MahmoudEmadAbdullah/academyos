import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { DEFAULT_COUNTRY_IMAGE } from 'src/shared/constants';

@Schema({
  _id: false,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Image {
  @Prop({ type: String, required: true, trim: true, default: DEFAULT_COUNTRY_IMAGE })
  image: string;
}

export const ImageSchema = SchemaFactory.createForClass(Image);
