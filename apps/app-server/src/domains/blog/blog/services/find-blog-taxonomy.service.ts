import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BlogAuthor, BlogAuthorDocument } from '../schemas/blog-author.schema';
import { BlogCategory, BlogCategoryDocument } from '../schemas/blog-category.schema';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { assertSpace } from '../utils/blog-space.util';

@Injectable()
export class FindBlogTaxonomyService {
  constructor(
    @InjectModel(BlogCategory.name) private readonly categoryModel: Model<BlogCategoryDocument>,
    @InjectModel(BlogAuthor.name) private readonly authorModel: Model<BlogAuthorDocument>,
    @InjectModel(BlogPost.name) private readonly postModel: Model<BlogPostDocument>,
  ) {}

  categories(space: string, locale?: string | null): Promise<Record<string, any>[]> {
    assertSpace(space);
    return this.categoryModel
      .find({ space, ...(locale ? { locale } : {}) })
      .sort({ order: 1, createdAt: 1 })
      .lean();
  }

  async authors(space: string): Promise<Record<string, any>[]> {
    assertSpace(space);
    const [authors, counts] = await Promise.all([
      this.authorModel.find({ space }).sort({ createdAt: 1 }).lean(),
      this.postModel.aggregate<{ _id: unknown; count: number }>([
        { $match: { space, deleted: false, author: { $ne: null } } },
        { $group: { _id: '$author', count: { $sum: 1 } } },
      ]),
    ]);
    const byId = new Map(counts.map((row) => [String(row._id), row.count]));
    return authors.map((author) => ({ ...author, postsCount: byId.get(String(author._id)) ?? 0 }));
  }

  tags(space: string, locale?: string | null) {
    assertSpace(space);
    return this.postModel.aggregate<{ slug: string; label: string; count: number }>([
      { $match: { space, deleted: false, ...(locale ? { locale } : {}) } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags.slug', label: { $first: '$tags.label' }, count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 200 },
      { $project: { _id: 0, slug: '$_id', label: 1, count: 1 } },
    ]);
  }
}
