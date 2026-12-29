import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { TuitionKind } from '@academyos/enums';

export type TuitionPriceDocument = TuitionPrice & Document;

@Schema({ timestamps: true, collection: 'tuition_prices' })
export class TuitionPrice {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Course', required: true })
  course: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'StudentGroup', default: null })
  group: Types.ObjectId | null;

  @Prop({ type: String, enum: Object.values(TuitionKind), required: true })
  kind: TuitionKind;

  @Prop({ type: Number, required: true, min: 0 })
  amountMinor: number;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  updatedBy: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const TuitionPriceSchema = SchemaFactory.createForClass(TuitionPrice);
TuitionPriceSchema.index({ platform: 1, course: 1, group: 1 }, { unique: true });
