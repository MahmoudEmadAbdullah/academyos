import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SUPPORTED_LOCALES, isSiteSpace } from 'src/shared/constants';
import { BlogCategory, BlogCategoryDocument } from '../schemas/blog-category.schema';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { normalizeImageRef } from '../utils/blog-body.util';
import { normalizeSlug } from '../utils/blog-post.util';
import { assertSpace, objectIdOr404 } from '../utils/blog-space.util';
import { RecomputeBlogCountsService } from './recompute-blog-counts.service';
import { BLOG_LIMITS } from '@academyos/constants';
import { BlogErrorCode } from '@academyos/enums';

export interface SaveBlogCategoryInput {
  id?: string | null;
  name: string;
  slug?: string | null;
  description?: string | null;
  cover?: string | null;
  hidden?: boolean | null;
  order?: number | null;
  seo?: { title?: string | null; description?: string | null } | null;
  locale?: string | null;
}

const line = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');

@Injectable()
export class SaveBlogCategoryService {
  constructor(
    @InjectModel(BlogCategory.name) private readonly model: Model<BlogCategoryDocument>,
    @InjectModel(BlogPost.name) private readonly postModel: Model<BlogPostDocument>,
    private readonly recomputeBlogCountsService: RecomputeBlogCountsService,
  ) {}

  async execute(space: string, input: SaveBlogCategoryInput): Promise<BlogCategoryDocument> {
    assertSpace(space);
    const site = isSiteSpace(space);
    const name = line(input.name, BLOG_LIMITS.categoryName);
    if (!name) throw new BadRequestException('يُرجى كتابة اسم القسم');

    const existing = input.id ? await this.model.findOne({ _id: objectIdOr404(input.id, 'القسم غير موجود'), space }) : null;
    if (input.id && !existing) throw new NotFoundException('القسم غير موجود');
    if (!existing && (await this.model.countDocuments({ space })) >= BLOG_LIMITS.categories) {
      throw new BadRequestException(`الحدّ الأقصى ${BLOG_LIMITS.categories} قسمًا`);
    }

    const locale = site ? (existing?.locale ?? input.locale ?? null) : null;
    if (site && !(SUPPORTED_LOCALES as readonly string[]).includes(locale ?? '')) throw new BadRequestException('يُرجى اختيار لغة القسم');

    const slug = input.slug?.trim() ? normalizeSlug(input.slug) : (existing?.slug ?? normalizeSlug(name) ?? `category-${Date.now().toString(36)}`);
    if (!slug) throw new BadRequestException('الرابط غير صالح. يُرجى استخدام حروف وأرقام وشُرَط فقط.');

    const values = {
      name,
      slug,
      description: line(input.description, BLOG_LIMITS.categoryDescription),
      cover: normalizeImageRef(input.cover, site),
      hidden: input.hidden === true,
      order: Number.isFinite(input.order) ? Number(input.order) : (existing?.order ?? (await this.model.countDocuments({ space }))),
      seo: {
        title: line(input.seo?.title, BLOG_LIMITS.seoTitle) || null,
        description: line(input.seo?.description, BLOG_LIMITS.seoDescription) || null,
      },
    };

    try {
      if (existing) {
        existing.set(values);
        return await existing.save();
      }
      return await this.model.create({ space, locale, ...values });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new ConflictException({ code: BlogErrorCode.SLUG_TAKEN, message: 'يوجد قسم آخر بالرابط نفسه' });
      throw error;
    }
  }

  async movePosts(space: string, fromId: string, toId: string | null): Promise<number> {
    assertSpace(space);
    const from = await this.model.findOne({ _id: objectIdOr404(fromId, 'القسم غير موجود'), space });
    if (!from) throw new NotFoundException('القسم غير موجود');
    const to = toId ? await this.model.findOne({ _id: objectIdOr404(toId, 'القسم غير موجود'), space }) : null;
    if (toId && !to) throw new NotFoundException('القسم غير موجود');
    if (to && String(to._id) === String(from._id)) return 0;

    const target = to ? (to._id as Types.ObjectId) : null;
    const [main, drafts] = await Promise.all([
      this.postModel.updateMany({ space, category: from._id }, { $set: { category: target }, $inc: { revision: 1 } }),
      this.postModel.updateMany({ space, 'draft.category': from._id }, { $set: { 'draft.category': target } }),
    ]);
    void drafts;
    await this.recomputeBlogCountsService.execute(space);
    return main.modifiedCount;
  }

  async delete(space: string, id: string): Promise<void> {
    assertSpace(space);
    const category = await this.model.findOne({ _id: objectIdOr404(id, 'القسم غير موجود'), space });
    if (!category) throw new NotFoundException('القسم غير موجود');
    const used = await this.postModel.exists({ space, $or: [{ category: category._id }, { 'draft.category': category._id }] });
    if (used) {
      throw new ConflictException({
        code: BlogErrorCode.CATEGORY_NOT_EMPTY,
        message: 'لا يمكن حذف قسم يحتوي على مقالات. يُرجى نقل مقالاته إلى قسم آخر أولًا، أو إخفاؤه.',
      });
    }
    await this.model.deleteOne({ _id: category._id, space });
  }
}
