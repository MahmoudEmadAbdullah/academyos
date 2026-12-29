import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { BLOG_SPACE_PATTERN, SUPPORTED_LOCALES } from 'src/shared/constants';
import type { BlogSeo } from './blog-post.schema';

export type BlogCategoryDocument = HydratedDocument<BlogCategory>;

@Schema({ timestamps: true, collection: 'blog_categories' })
export class BlogCategory {
  @Prop({ type: String, required: true, match: BLOG_SPACE_PATTERN })
  space: string;

  @Prop({ type: String, enum: [...SUPPORTED_LOCALES, null], default: null })
  locale: string | null;

  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, required: true })
  slug: string;

  @Prop({ type: String, default: '' })
  description: string;

  @Prop({ type: String, default: null })
  cover: string | null;

  @Prop({ type: Object, default: () => ({}) })
  seo: BlogSeo;

  @Prop({ type: Number, default: 0 })
  order: number;

  @Prop({ type: Boolean, default: false })
  hidden: boolean;

  @Prop({ type: Number, default: 0 })
  postsCount: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export const BlogCategorySchema = SchemaFactory.createForClass(BlogCategory);

BlogCategorySchema.index({ space: 1, locale: 1, slug: 1 }, { unique: true });
BlogCategorySchema.index({ space: 1, order: 1 });
