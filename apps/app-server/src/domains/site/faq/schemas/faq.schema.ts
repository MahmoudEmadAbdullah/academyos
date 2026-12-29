import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { FAQ_PAGES } from '@academyos/constants';

export type FaqCategoryDocument = HydratedDocument<FaqCategory>;
export type FaqItemDocument = HydratedDocument<FaqItem>;

@Schema({ timestamps: true })
export class FaqCategory {
  @Prop({ required: true, lowercase: true, trim: true })
  key: string;

  @Prop({ type: { ar: String, en: String }, _id: false, required: true })
  title: { ar: string; en: string };

  @Prop({ type: [String], default: () => [...FAQ_PAGES] })
  pages: string[];

  @Prop({ type: Number, default: 0 })
  order: number;

  @Prop({ default: true })
  active: boolean;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
}

@Schema({ timestamps: true })
export class FaqItem {
  @Prop({ required: true, lowercase: true, trim: true })
  key: string;

  @Prop({ required: true, lowercase: true, trim: true })
  category: string;

  @Prop({ type: { ar: String, en: String }, _id: false, required: true })
  question: { ar: string; en: string };

  @Prop({ type: { ar: String, en: String }, _id: false, required: true })
  answer: { ar: string; en: string };

  @Prop({ type: Number, default: 0 })
  order: number;

  @Prop({ default: true })
  active: boolean;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
}

export const FaqCategorySchema = SchemaFactory.createForClass(FaqCategory);
export const FaqItemSchema = SchemaFactory.createForClass(FaqItem);

FaqCategorySchema.index({ key: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
FaqItemSchema.index({ key: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
FaqItemSchema.index({ category: 1, order: 1 });
