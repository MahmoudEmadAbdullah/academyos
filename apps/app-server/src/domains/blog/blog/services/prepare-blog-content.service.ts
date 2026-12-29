import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { isSiteSpace } from 'src/shared/constants';
import { BlogAuthor, BlogAuthorDocument } from '../schemas/blog-author.schema';
import { BlogCategory, BlogCategoryDocument } from '../schemas/blog-category.schema';
import type { BlogPostContent } from '../schemas/blog-post.schema';
import { bodyBytes, normalizeBlogBody, normalizeImageRef } from '../utils/blog-body.util';
import { normalizeTags } from '../utils/blog-post.util';
import { BLOG_LIMITS } from '@academyos/constants';

export interface BlogContentInput {
  title: string;
  excerpt?: string | null;
  cover?: string | null;
  body: unknown;
  category?: string | null;
  author?: string | null;
  tags?: string[] | null;
  seo?: { title?: string | null; description?: string | null; image?: string | null; noindex?: boolean | null } | null;
}

const line = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');

@Injectable()
export class PrepareBlogContentService {
  constructor(
    @InjectModel(BlogCategory.name) private readonly categoryModel: Model<BlogCategoryDocument>,
    @InjectModel(BlogAuthor.name) private readonly authorModel: Model<BlogAuthorDocument>,
  ) {}

  async execute(space: string, input: BlogContentInput): Promise<BlogPostContent> {
    const site = isSiteSpace(space);
    const title = line(input.title, BLOG_LIMITS.title);
    if (!title) throw new BadRequestException('يُرجى كتابة عنوان المقالة');

    const body = normalizeBlogBody(input.body, { site });
    if (bodyBytes(body) > BLOG_LIMITS.bodyBytes) {
      throw new BadRequestException('نصّ المقالة أطول من المسموح. يُرجى تقسيمها إلى أكثر من مقالة.');
    }

    const [category, author] = await Promise.all([this.category(space, input.category), this.author(space, input.author)]);
    const seo = input.seo ?? {};

    return {
      title,
      excerpt: line(input.excerpt, BLOG_LIMITS.excerpt),
      cover: normalizeImageRef(input.cover, site),
      body,
      category,
      author,
      tags: normalizeTags(input.tags ?? []),
      seo: {
        title: line(seo.title, BLOG_LIMITS.seoTitle) || null,
        description: line(seo.description, BLOG_LIMITS.seoDescription) || null,
        image: normalizeImageRef(seo.image, site),
        noindex: seo.noindex === true,
      },
    };
  }

  private async category(space: string, id: string | null | undefined): Promise<Types.ObjectId | null> {
    if (!id) return null;
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('القسم غير موجود');
    const found = await this.categoryModel.exists({ _id: new Types.ObjectId(id), space });
    if (!found) throw new BadRequestException('القسم غير موجود');
    return new Types.ObjectId(id);
  }

  private async author(space: string, id: string | null | undefined): Promise<Types.ObjectId | null> {
    if (!id) return null;
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('الكاتب غير موجود');
    const found = await this.authorModel.exists({ _id: new Types.ObjectId(id), space });
    if (!found) throw new BadRequestException('الكاتب غير موجود');
    return new Types.ObjectId(id);
  }
}

export function assertPublishable(content: Pick<BlogPostContent, 'title' | 'body'>): void {
  if (!content.title?.trim()) throw new BadRequestException('يُرجى كتابة عنوان المقالة قبل نشرها');
  if (!content.body?.length) throw new BadRequestException('لا يمكن نشر مقالة فارغة. يُرجى كتابة محتواها أولًا.');
}
