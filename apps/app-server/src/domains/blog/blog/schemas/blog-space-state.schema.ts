import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { BLOG_SPACE_PATTERN } from 'src/shared/constants';

export type BlogSpaceStateDocument = HydratedDocument<BlogSpaceState>;

@Schema({ collection: 'blog_space_states', timestamps: true })
export class BlogSpaceState {
  @Prop({ type: String, required: true, match: BLOG_SPACE_PATTERN })
  space: string;

  @Prop({ type: Date, default: null })
  menuLinkAt: Date | null;
}

export const BlogSpaceStateSchema = SchemaFactory.createForClass(BlogSpaceState);

BlogSpaceStateSchema.index({ space: 1 }, { unique: true });
