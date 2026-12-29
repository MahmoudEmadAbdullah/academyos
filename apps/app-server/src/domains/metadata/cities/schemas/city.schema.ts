import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { Document, Types } from 'mongoose';

export type CityDocument = City & Document;

@Schema({ timestamps: true })
export class City {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Country', required: true, index: true })
  country: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop()
  description?: string;

  @Prop({
    type: [Number],
    default: null,
    validate: {
      validator: (v: number[] | null) =>
        v === null ||
        (Array.isArray(v) &&
          v.length === 2 &&
          v[0] >= -180 &&
          v[0] <= 180 &&
          v[1] >= -90 &&
          v[1] <= 90),
      message: 'coordinates must be [longitude, latitude] within valid ranges',
    },
  })
  coordinates: [number, number] | null;

  @Prop({ default: true })
  active: boolean;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CitySchema = SchemaFactory.createForClass(City);

CitySchema.plugin(scidPlugin, { type: ScidType.City });

CitySchema.index({ coordinates: '2dsphere' });
