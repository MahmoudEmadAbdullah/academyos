import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BLOG_SCHEDULED_SWEEP_LOOKBACK_MS } from 'src/shared/constants';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { RecomputeBlogCountsService } from './recompute-blog-counts.service';

@Injectable()
export class AnnounceScheduledBlogPostsService {
  constructor(
    @InjectModel(BlogPost.name) private readonly model: Model<BlogPostDocument>,
    private readonly recomputeBlogCountsService: RecomputeBlogCountsService,
  ) {}

  async execute(now: Date = new Date()): Promise<string[]> {
    const due = await this.model
      .find({
        deleted: false,
        announcedAt: null,
        publishedAt: { $ne: null, $lte: now, $gte: new Date(now.getTime() - BLOG_SCHEDULED_SWEEP_LOOKBACK_MS) },
      })
      .select('_id space publishedAt')
      .limit(500)
      .lean();

    const spaces = new Set<string>();
    for (const post of due) {
      const claimed = await this.model.updateOne(
        { _id: post._id, announcedAt: null, publishedAt: post.publishedAt },
        [{ $set: { announcedAt: now, firstPublishedAt: { $ifNull: ['$firstPublishedAt', '$publishedAt'] } } }],
      );
      if (claimed.modifiedCount) spaces.add(post.space);
    }
    await Promise.all([...spaces].map((space) => this.recomputeBlogCountsService.execute(space)));
    return [...spaces];
  }
}
