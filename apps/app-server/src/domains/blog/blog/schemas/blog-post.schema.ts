import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { BLOG_SPACE_PATTERN, SUPPORTED_LOCALES } from 'src/shared/constants';
import type { BlogBlock } from '../utils/blog-body.util';
import type { BlogTag } from '../utils/blog-post.util';

export type BlogPostDocument = HydratedDocument<BlogPost>;

export interface BlogSeo {
  title?: string | null;
  description?: string | null;
  image?: string | null;
  noindex?: boolean;
}

export interface BlogPostContent {
  title: string;
  excerpt: string;
  cover: string | null;
  body: BlogBlock[];
  category: Types.ObjectId | null;
  author: Types.ObjectId | null;
  tags: BlogTag[];
  seo: BlogSeo;
}

export interface BlogPostDraft extends BlogPostContent {
  savedAt: Date;
  savedBy: Types.ObjectId | null;
}

@Schema({ timestamps: true, collection: 'blog_posts' })
export class BlogPost {
  @Prop({ type: String, required: true, match: BLOG_SPACE_PATTERN })
  space: string;

  @Prop({ type: String, enum: [...SUPPORTED_LOCALES, null], default: null })
  locale: string | null;

  @Prop({ type: Types.ObjectId, ref: 'BlogPost', default: null })
  translationOf: Types.ObjectId | null;

  @Prop({ type: String, required: true })
  title: string;

  @Prop({ type: String, required: true })
  slug: string;

  @Prop({ type: [String], default: [] })
  previousSlugs: string[];

  @Prop({ type: String, default: '' })
  excerpt: string;

  @Prop({ type: String, default: null })
  cover: string | null;

  @Prop({ type: [Object], default: [] })
  body: BlogBlock[];

  @Prop({ type: Types.ObjectId, ref: 'BlogCategory', default: null })
  category: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'BlogAuthor', default: null })
  author: Types.ObjectId | null;

  @Prop({ type: [{ _id: false, slug: String, label: String }], default: [] })
  tags: BlogTag[];

  @Prop({ type: Object, default: () => ({}) })
  seo: BlogSeo;

  @Prop({ type: Date, default: null })
  publishedAt: Date | null;

  @Prop({ type: Date, default: null })
  firstPublishedAt: Date | null;

  @Prop({ type: Date, default: null })
  contentUpdatedAt: Date | null;

  @Prop({ type: Date, default: null })
  announcedAt: Date | null;

  @Prop({ type: Object, default: null })
  draft: BlogPostDraft | null;

  @Prop({ type: Number, default: 1 })
  readingMinutes: number;

  @Prop({ type: Number, default: 0 })
  revision: number;

  @Prop({ type: Boolean, default: false })
  featured: boolean;

  @Prop({ type: String, default: '', select: false })
  searchTerms: string;

  @Prop({ type: Number, default: 0 })
  views: number;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  updatedBy: Types.ObjectId | null;

  @Prop({ type: Boolean, default: false })
  deleted: boolean;

  @Prop({ type: Date, default: null })
  deletedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const BlogPostSchema = SchemaFactory.createForClass(BlogPost);

BlogPostSchema.index({ space: 1, slug: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
BlogPostSchema.index({ space: 1, previousSlugs: 1 });
BlogPostSchema.index({ space: 1, deleted: 1, publishedAt: -1 });
BlogPostSchema.index({ space: 1, deleted: 1, category: 1, publishedAt: -1 });
BlogPostSchema.index({ space: 1, deleted: 1, 'tags.slug': 1, publishedAt: -1 });
BlogPostSchema.index({ space: 1, deleted: 1, author: 1, publishedAt: -1 });
BlogPostSchema.index({ space: 1, locale: 1, deleted: 1, publishedAt: -1 });
BlogPostSchema.index({ publishedAt: 1, announcedAt: 1 }, { partialFilterExpression: { deleted: false } });
BlogPostSchema.index({ searchTerms: 'text' }, { default_language: 'none' });
