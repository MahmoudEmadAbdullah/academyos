import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BlogCategory, BlogCategoryDocument } from '../schemas/blog-category.schema';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { publishedFilter } from '../utils/blog-post.util';
import { assertSpace } from '../utils/blog-space.util';

@Injectable()
export class RecomputeBlogCountsService {
  constructor(
    @InjectModel(BlogPost.name) private readonly postModel: Model<BlogPostDocument>,
    @InjectModel(BlogCategory.name) private readonly categoryModel: Model<BlogCategoryDocument>,
  ) {}

  async execute(space: string): Promise<void> {
    assertSpace(space);
    const rows = await this.postModel.aggregate<{ _id: unknown; count: number }>([
      { $match: { ...publishedFilter(space), category: { $ne: null } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const counts = new Map(rows.map((row) => [String(row._id), row.count]));
    const categories = await this.categoryModel.find({ space }).select('_id postsCount').lean();
    const writes = categories
      .filter((category) => (counts.get(String(category._id)) ?? 0) !== category.postsCount)
      .map((category) => ({
        updateOne: { filter: { _id: category._id, space }, update: { $set: { postsCount: counts.get(String(category._id)) ?? 0 } } },
      }));
    if (writes.length) await this.categoryModel.bulkWrite(writes);
  }
}
