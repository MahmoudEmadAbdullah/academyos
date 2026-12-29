import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { OfferScope } from '@academyos/enums';

export type OfferDocument = Offer & Document;

@Schema({ timestamps: true })
export class Offer {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ type: String, enum: Object.values(OfferScope), required: true })
  scope: OfferScope;

  @Prop({ type: Types.ObjectId, ref: 'Course', default: null })
  course: Types.ObjectId | null;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Course' }], default: [] })
  courses: Types.ObjectId[];

  @Prop({ type: Number, required: true, min: 0 })
  priceMinor: number;

  @Prop({ type: Number, default: null, min: 1 })
  earlyPriceMinor: number | null;

  @Prop({ type: Date, default: null })
  earlyEndsAt: Date | null;

  @Prop({ type: Number, default: null, min: 1 })
  durationDays: number | null;

  @Prop({ default: true })
  active: boolean;

  @Prop({ type: Number, default: 0 })
  position: number;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const OfferSchema = SchemaFactory.createForClass(Offer);

OfferSchema.plugin(scidPlugin, { type: ScidType.Offer });
OfferSchema.index({ platform: 1, deleted: 1, active: 1, position: 1 });
OfferSchema.index({ platform: 1, course: 1, deleted: 1 });
OfferSchema.index({ platform: 1, courses: 1, deleted: 1 });
