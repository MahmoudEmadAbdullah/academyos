import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { BLOG_PAGE_SIZE_MAX } from 'src/shared/constants';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { blogSearchTerms } from '../utils/blog-body.util';
import { stateFilter } from '../utils/blog-post.util';
import { assertSpace, objectIdOr404 } from '../utils/blog-space.util';
import { DeleteBlogPostsService } from './delete-blog-posts.service';
import { BlogPostFilter } from '@academyos/constants';
import { BlogPostState } from '@academyos/enums';

export interface FindBlogPostsInput {
  filter?: BlogPostFilter | null;
  search?: string | null;
  category?: string | null;
  author?: string | null;
  locale?: string | null;
  page?: number | null;
  limit?: number | null;
  selected?: string[] | null;
}

const LIST_FIELDS = '-body -draft.body -searchTerms';

@Injectable()
export class FindBlogPostsService {
  constructor(@InjectModel(BlogPost.name) private readonly model: Model<BlogPostDocument>) {}

  async execute(space: string, input: FindBlogPostsInput) {
    assertSpace(space);
    const now = new Date();
    const limit = Math.min(Math.max(Number(input.limit) || 20, 1), BLOG_PAGE_SIZE_MAX);
    const page = Math.max(Number(input.page) || 1, 1);

    const base: FilterQuery<BlogPostDocument> = { space };
    if (input.locale) base.locale = input.locale;
    if (input.category === 'none') base.category = null;
    else if (input.category && Types.ObjectId.isValid(input.category)) base.category = new Types.ObjectId(input.category);
    if (input.author && Types.ObjectId.isValid(input.author)) base.author = new Types.ObjectId(input.author);
    const terms = blogSearchTerms(input.search ?? '');
    if (terms) base.$text = { $search: terms };

    const scoped = (filter: BlogPostFilter): FilterQuery<BlogPostDocument> => {
      if (filter === 'trash') return { ...base, ...DeleteBlogPostsService.trashFilter(now) };
      if (filter === 'all') return { ...base, deleted: false };
      return { ...base, deleted: false, ...stateFilter(filter as unknown as BlogPostState, now) };
    };

    const filter = input.filter ?? 'all';
    const selected = (input.selected ?? []).filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
    const query = { ...scoped(filter), ...(selected.length ? { _id: { $nin: selected } } : {}) };

    const [rows, total, picked, counts] = await Promise.all([
      this.model
        .find(query)
        .select(LIST_FIELDS)
        .sort({ featured: -1, updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('category', 'name slug hidden')
        .populate('author', 'name')
        .lean(),
      this.model.countDocuments(query),
      selected.length && page === 1
        ? this.model.find({ space, deleted: false, _id: { $in: selected } }).select(LIST_FIELDS).populate('category', 'name slug hidden').populate('author', 'name').lean()
        : Promise.resolve([] as never[]),
      this.counts(scoped),
    ]);

    const pickedRows = picked as typeof rows;
    const ordered = selected.map((id) => pickedRows.find((row) => String(row._id) === String(id))).filter(Boolean) as typeof rows;
    return { rows: [...ordered, ...rows], total, page, limit, pages: Math.max(1, Math.ceil(total / limit)), counts };
  }

  async one(space: string, id: string) {
    assertSpace(space);
    const post = await this.model
      .findOne({ _id: objectIdOr404(id), space, $or: [{ deleted: false }, DeleteBlogPostsService.trashFilter()] })
      .populate('category', 'name slug hidden')
      .populate('author', 'name')
      .populate('updatedBy', 'name')
      .lean();
    if (!post) throw new NotFoundException('المقالة غير موجودة');
    return post;
  }

  private async counts(scoped: (filter: BlogPostFilter) => FilterQuery<BlogPostDocument>) {
    const keys: BlogPostFilter[] = ['all', 'published', 'scheduled', 'draft', 'trash'];
    const values = await Promise.all(keys.map((key) => this.model.countDocuments(scoped(key))));
    return Object.fromEntries(keys.map((key, index) => [key, values[index]])) as Record<BlogPostFilter, number>;
  }
}
