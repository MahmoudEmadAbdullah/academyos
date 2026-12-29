import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { BLOG_SPACE_PATTERN } from 'src/shared/constants';

export type BlogPostDailyDocument = HydratedDocument<BlogPostDaily>;

@Schema({ collection: 'blog_post_daily' })
export class BlogPostDaily {
  @Prop({ type: String, required: true, match: BLOG_SPACE_PATTERN })
  space: string;

  @Prop({ type: Types.ObjectId, ref: 'BlogPost', required: true })
  post: Types.ObjectId;

  @Prop({ type: String, required: true })
  day: string;

  @Prop({ type: Number, default: 0 })
  views: number;
}

export const BlogPostDailySchema = SchemaFactory.createForClass(BlogPostDaily);

BlogPostDailySchema.index({ post: 1, day: 1 }, { unique: true });
BlogPostDailySchema.index({ space: 1, day: 1 });
