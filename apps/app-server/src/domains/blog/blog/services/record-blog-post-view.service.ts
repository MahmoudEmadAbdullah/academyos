import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { cairoDay } from 'src/shared/utils/cairo-day.util';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { BlogPostView, BlogPostViewDocument } from '../schemas/blog-post-view.schema';
import { BlogPostDaily, BlogPostDailyDocument } from '../schemas/blog-post-daily.schema';
import { normalizeSlug, publishedFilter } from '../utils/blog-post.util';
import { assertSpace } from '../utils/blog-space.util';

const VISITOR = /^[A-Za-z0-9_-]{8,64}$/;

@Injectable()
export class RecordBlogPostViewService {
  constructor(
    @InjectModel(BlogPost.name) private readonly model: Model<BlogPostDocument>,
    @InjectModel(BlogPostView.name) private readonly viewModel: Model<BlogPostViewDocument>,
    @InjectModel(BlogPostDaily.name) private readonly dailyModel: Model<BlogPostDailyDocument>,
  ) {}

  async execute(space: string, rawSlug: string, visitor: string): Promise<void> {
    try {
      assertSpace(space);
      const slug = normalizeSlug(rawSlug);
      if (!slug || !VISITOR.test(visitor)) return;
      const post = await this.model.findOne({ ...publishedFilter(space), slug }).select('_id').lean();
      if (!post) return;
      const day = cairoDay(new Date());
      await this.viewModel.create({ post: post._id, visitor, day });
      await Promise.all([
        this.model.updateOne({ _id: post._id, space }, { $inc: { views: 1 } }),
        this.dailyModel.updateOne({ post: post._id, day }, { $inc: { views: 1 }, $setOnInsert: { space } }, { upsert: true }),
      ]);
    } catch {
    }
  }
}
