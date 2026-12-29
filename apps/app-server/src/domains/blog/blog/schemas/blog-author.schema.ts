import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { BLOG_SPACE_PATTERN } from 'src/shared/constants';

export type BlogAuthorDocument = HydratedDocument<BlogAuthor>;

@Schema({ timestamps: true, collection: 'blog_authors' })
export class BlogAuthor {
  @Prop({ type: String, required: true, match: BLOG_SPACE_PATTERN })
  space: string;

  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, required: true })
  slug: string;

  @Prop({ type: String, default: '' })
  title: string;

  @Prop({ type: String, default: '' })
  bio: string;

  @Prop({ type: String, default: null })
  avatar: string | null;

  @Prop({ type: [{ _id: false, label: String, href: String }], default: [] })
  links: { label: string; href: string }[];

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  user: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const BlogAuthorSchema = SchemaFactory.createForClass(BlogAuthor);

BlogAuthorSchema.index({ space: 1, slug: 1 }, { unique: true });
