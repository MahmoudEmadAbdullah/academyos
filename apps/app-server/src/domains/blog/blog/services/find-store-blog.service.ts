import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { BLOG_PAGE_SIZE_MAX, BLOG_RELATED_MAX, BLOG_RSS_SIZE, isSiteSpace } from 'src/shared/constants';
import { BlogAuthor, BlogAuthorDocument } from '../schemas/blog-author.schema';
import { BlogCategory, BlogCategoryDocument } from '../schemas/blog-category.schema';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { blogSearchTerms } from '../utils/blog-body.util';
import { normalizeSlug, pickRelated, publishedFilter } from '../utils/blog-post.util';
import { StorePost, StorePostSource, StorePostSummary, toStorePost, toStorePostSummary } from '../utils/blog-present.util';
import { assertSpace } from '../utils/blog-space.util';
import { BLOG_PAGE_SIZE } from '@academyos/constants';

export interface StoreBlogListInput {
  category?: string | null;
  tag?: string | null;
  author?: string | null;
  search?: string | null;
  page?: number | null;
  limit?: number | null;
  locale?: string | null;
}

export interface StoreBlogList {
  posts: StorePostSummary[];
  total: number;
  page: number;
  pages: number;
  category: { id: string; name: string; slug: string; description: string; cover: string | null; seo: { title: string | null; description: string | null } } | null;
  tag: { slug: string; label: string } | null;
  author: { id: string; name: string; slug: string; title: string; bio: string; avatar: string | null; links: { label: string; href: string }[] } | null;
  notFound: boolean;
}

const LIST_FIELDS = '-draft -searchTerms -previousSlugs -createdBy -updatedBy';
const CATEGORY_FIELDS = 'name slug hidden';
const AUTHOR_FIELDS = 'name slug title bio avatar links';

@Injectable()
export class FindStoreBlogService {
  constructor(
    @InjectModel(BlogPost.name) private readonly model: Model<BlogPostDocument>,
    @InjectModel(BlogCategory.name) private readonly categoryModel: Model<BlogCategoryDocument>,
    @InjectModel(BlogAuthor.name) private readonly authorModel: Model<BlogAuthorDocument>,
  ) {}

  async list(space: string, input: StoreBlogListInput): Promise<StoreBlogList> {
    assertSpace(space);
    const now = new Date();
    const limit = Math.min(Math.max(Number(input.limit) || BLOG_PAGE_SIZE, 1), BLOG_PAGE_SIZE_MAX);
    const page = Math.max(Number(input.page) || 1, 1);
    const empty: StoreBlogList = { posts: [], total: 0, page, pages: 1, category: null, tag: null, author: null, notFound: true };

    const query: FilterQuery<BlogPostDocument> = { ...publishedFilter(space, now), ...(await this.visibleCategoryFilter(space)) };
    if (isSiteSpace(space) && input.locale) query.locale = input.locale;

    let category: StoreBlogList['category'] = null;
    if (input.category) {
      const slug = normalizeSlug(input.category);
      const row = slug ? await this.categoryModel.findOne({ space, slug, hidden: false, ...(isSiteSpace(space) && input.locale ? { locale: input.locale } : {}) }).lean() : null;
      if (!row) return empty;
      category = {
        id: String(row._id),
        name: row.name,
        slug: row.slug,
        description: row.description ?? '',
        cover: row.cover ?? null,
        seo: { title: row.seo?.title ?? null, description: row.seo?.description ?? null },
      };
      query.category = row._id;
    }

    let author: StoreBlogList['author'] = null;
    if (input.author) {
      const slug = normalizeSlug(input.author);
      const row = slug ? await this.authorModel.findOne({ space, slug }).lean() : null;
      if (!row) return empty;
      author = { id: String(row._id), name: row.name, slug: row.slug, title: row.title ?? '', bio: row.bio ?? '', avatar: row.avatar ?? null, links: row.links ?? [] };
      query.author = row._id;
    }

    let tag: StoreBlogList['tag'] = null;
    if (input.tag) {
      const slug = normalizeSlug(input.tag);
      if (!slug) return empty;
      query['tags.slug'] = slug;
    }

    const terms = blogSearchTerms(input.search ?? '');
    if (terms) query.$text = { $search: terms };

    const [rows, total] = await Promise.all([
      this.model
        .find(query)
        .select(LIST_FIELDS)
        .sort({ featured: -1, publishedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('category', CATEGORY_FIELDS)
        .populate('author', AUTHOR_FIELDS)
        .lean(),
      this.model.countDocuments(query),
    ]);
    const posts = this.present(rows, now);

    if (input.tag) {
      const label = posts.flatMap((post) => post.tags).find((item) => item.slug === query['tags.slug'])?.label;
      if (!total || !label) return empty;
      tag = { slug: query['tags.slug'] as string, label };
    }

    return { posts, total, page, pages: Math.max(1, Math.ceil(total / limit)), category, tag, author, notFound: false };
  }

  async post(space: string, rawSlug: string, locale?: string | null): Promise<{ post: StorePost; related: StorePostSummary[]; translation: { slug: string; locale: string } | null } | { redirect: string } | null> {
    assertSpace(space);
    const now = new Date();
    const slug = normalizeSlug(safeDecode(rawSlug));
    if (!slug) return null;
    const base = { ...publishedFilter(space, now), ...(await this.visibleCategoryFilter(space)), ...(isSiteSpace(space) && locale ? { locale } : {}) };

    const row = await this.model.findOne({ ...base, slug }).select('-draft -searchTerms -createdBy -updatedBy').populate('category', CATEGORY_FIELDS).populate('author', AUTHOR_FIELDS).lean();
    if (!row) {
      const moved = await this.model.findOne({ ...base, previousSlugs: slug }).select('slug').lean();
      return moved ? { redirect: moved.slug } : null;
    }
    const post = toStorePost(row as unknown as StorePostSource, now);
    if (!post) return null;

    const [related, translation] = await Promise.all([this.related(base, post), this.translationOf(space, row.translationOf, now)]);
    return { post, related, translation };
  }

  async pick(space: string, input: { ids?: string[]; category?: string | null; tag?: string | null; limit: number }): Promise<StorePostSummary[]> {
    assertSpace(space);
    const now = new Date();
    const query: FilterQuery<BlogPostDocument> = { ...publishedFilter(space, now), ...(await this.visibleCategoryFilter(space)) };
    const ids = (input.ids ?? []).filter((id) => Types.ObjectId.isValid(id));
    if (ids.length) {
      const rows = await this.model.find({ ...query, _id: { $in: ids.map((id) => new Types.ObjectId(id)) } }).select(LIST_FIELDS).populate('category', CATEGORY_FIELDS).populate('author', AUTHOR_FIELDS).lean();
      const byId = new Map(this.present(rows, now).map((post) => [post.id, post]));
      return ids.map((id) => byId.get(id)).filter((post): post is StorePostSummary => Boolean(post)).slice(0, input.limit);
    }
    if (input.category && Types.ObjectId.isValid(input.category)) query.category = new Types.ObjectId(input.category);
    const tag = input.tag ? normalizeSlug(input.tag) : null;
    if (tag) query['tags.slug'] = tag;
    const rows = await this.model.find(query).select(LIST_FIELDS).sort({ featured: -1, publishedAt: -1 }).limit(input.limit).populate('category', CATEGORY_FIELDS).populate('author', AUTHOR_FIELDS).lean();
    return this.present(rows, now);
  }

  async categories(space: string, locale?: string | null) {
    assertSpace(space);
    const rows = await this.categoryModel
      .find({ space, hidden: false, postsCount: { $gt: 0 }, ...(isSiteSpace(space) && locale ? { locale } : {}) })
      .sort({ order: 1, createdAt: 1 })
      .lean();
    return rows.map((row) => ({ id: String(row._id), name: row.name, slug: row.slug, description: row.description ?? '', postsCount: row.postsCount }));
  }

  async feed(space: string, locale?: string | null, limit = BLOG_RSS_SIZE * 50) {
    assertSpace(space);
    const now = new Date();
    const rows = await this.model
      .find({ ...publishedFilter(space, now), ...(await this.visibleCategoryFilter(space)), 'seo.noindex': { $ne: true }, ...(isSiteSpace(space) && locale ? { locale } : {}) })
      .select('slug title excerpt body publishedAt firstPublishedAt contentUpdatedAt locale category author tags readingMinutes featured cover deleted')
      .sort({ publishedAt: -1 })
      .limit(limit)
      .populate('category', CATEGORY_FIELDS)
      .populate('author', AUTHOR_FIELDS)
      .lean();
    return this.present(rows, now);
  }

  async publishedId(space: string, rawSlug: string): Promise<string | null> {
    assertSpace(space);
    const slug = normalizeSlug(safeDecode(rawSlug));
    if (!slug) return null;
    const row = await this.model.findOne({ ...publishedFilter(space), $or: [{ slug }, { previousSlugs: slug }] }).select('_id').lean();
    return row ? String(row._id) : null;
  }

  async hasPosts(space: string): Promise<boolean> {
    assertSpace(space);
    return Boolean(await this.model.exists(publishedFilter(space)));
  }

  private async related(base: FilterQuery<BlogPostDocument>, post: StorePost): Promise<StorePostSummary[]> {
    const tagSlugs = post.tags.map((tag) => tag.slug);
    const or: FilterQuery<BlogPostDocument>[] = [{}];
    if (post.category) or.unshift({ category: new Types.ObjectId(post.category.id) });
    if (tagSlugs.length) or.unshift({ 'tags.slug': { $in: tagSlugs } });
    const rows = await this.model
      .find({ ...base, _id: { $ne: new Types.ObjectId(post.id) }, $or: or })
      .select(LIST_FIELDS)
      .sort({ publishedAt: -1 })
      .limit(60)
      .populate('category', CATEGORY_FIELDS)
      .populate('author', AUTHOR_FIELDS)
      .lean();
    const summaries = this.present(rows, new Date());
    const ids = pickRelated(
      { id: post.id, category: post.category?.id ?? '', tags: tagSlugs },
      summaries.map((item) => ({ id: item.id, category: item.category?.id ?? '', tags: item.tags.map((tag) => tag.slug), publishedAt: item.publishedAt })),
      BLOG_RELATED_MAX,
    );
    const byId = new Map(summaries.map((item) => [item.id, item]));
    return ids.map((id) => byId.get(id)!).filter(Boolean);
  }

  private async translationOf(space: string, id: unknown, now: Date) {
    if (!isSiteSpace(space) || !id) return null;
    const row = await this.model.findOne({ ...publishedFilter(space, now), _id: id }).select('slug locale').lean();
    return row?.locale ? { slug: row.slug, locale: row.locale } : null;
  }

  private async visibleCategoryFilter(space: string): Promise<FilterQuery<BlogPostDocument>> {
    const hidden = await this.categoryModel.find({ space, hidden: true }).select('_id').lean();
    return hidden.length ? { category: { $nin: hidden.map((row) => row._id) } } : {};
  }

  private present(rows: unknown[], now: Date): StorePostSummary[] {
    return rows.map((row) => toStorePostSummary(row as StorePostSource, now)).filter((post): post is StorePostSummary => Boolean(post));
  }
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
