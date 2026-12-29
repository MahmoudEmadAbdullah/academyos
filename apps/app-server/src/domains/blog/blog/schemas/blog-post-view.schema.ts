import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type BlogPostViewDocument = HydratedDocument<BlogPostView>;

@Schema({ collection: 'blog_post_views' })
export class BlogPostView {
  @Prop({ type: Types.ObjectId, ref: 'BlogPost', required: true })
  post: Types.ObjectId;

  @Prop({ type: String, required: true })
  visitor: string;

  @Prop({ type: String, required: true })
  day: string;

  @Prop({ type: Date, default: () => new Date() })
  createdAt: Date;
}

export const BlogPostViewSchema = SchemaFactory.createForClass(BlogPostView);

BlogPostViewSchema.index({ post: 1, visitor: 1, day: 1 }, { unique: true });
BlogPostViewSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2 * 24 * 60 * 60 });
