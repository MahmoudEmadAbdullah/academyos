import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';

export type CourseCategoryDocument = CourseCategory & Document;

@Schema({ timestamps: true })
export class CourseCategory {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'CourseCategory', default: null })
  parent: Types.ObjectId | null;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ type: String, default: null })
  shortName: string | null;

  @Prop({ required: true, lowercase: true, trim: true })
  slug: string;

  @Prop({ type: [String], default: [] })
  previousSlugs: string[];

  @Prop({ type: String, default: null })
  description: string | null;

  @Prop({ type: String, default: null })
  icon: string | null;

  @Prop({ type: String, default: null })
  cover: string | null;

  @Prop({ type: Number, default: 0 })
  position: number;

  @Prop({ default: false })
  hidden: boolean;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CourseCategorySchema = SchemaFactory.createForClass(CourseCategory);

CourseCategorySchema.plugin(scidPlugin, { type: ScidType.CourseCategory });

CourseCategorySchema.index({ platform: 1, slug: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
CourseCategorySchema.index({ platform: 1, deleted: 1, parent: 1, position: 1 });
CourseCategorySchema.index({ platform: 1, previousSlugs: 1 });
