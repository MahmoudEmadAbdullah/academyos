import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ThemeReviewDocument = ThemeReview & Document;

@Schema({ timestamps: true })
export class ThemeReview {
  @Prop({ type: Types.ObjectId, ref: 'Theme', required: true })
  theme: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: Number, required: true, min: 1, max: 5 })
  rating: number;

  @Prop({ type: String, default: '' })
  comment: string;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ThemeReviewSchema = SchemaFactory.createForClass(ThemeReview);

ThemeReviewSchema.index({ theme: 1, platform: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
ThemeReviewSchema.index({ theme: 1, deleted: 1, updatedAt: -1 });
