import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SUPPORTED_LOCALES, isSiteSpace } from 'src/shared/constants';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { blogSearchTerms, bodyTexts, readingMinutes } from '../utils/blog-body.util';
import { normalizeSlug, slugCandidate, slugFromTitle } from '../utils/blog-post.util';
import { assertSpace } from '../utils/blog-space.util';
import { BlogContentInput, PrepareBlogContentService } from './prepare-blog-content.service';
import { BLOG_LIMITS } from '@academyos/constants';

export interface CreateBlogPostInput extends BlogContentInput {
  slug?: string | null;
  locale?: string | null;
}

export function derivedFields(content: { title: string; excerpt: string; body: BlogPost['body']; tags: BlogPost['tags'] }) {
  return {
    readingMinutes: readingMinutes(content.body),
    searchTerms: blogSearchTerms(content.title, content.excerpt, content.tags.map((tag) => tag.label).join(' '), ...bodyTexts(content.body)),
  };
}

@Injectable()
export class CreateBlogPostService {
  constructor(
    @InjectModel(BlogPost.name) private readonly model: Model<BlogPostDocument>,
    private readonly prepareBlogContentService: PrepareBlogContentService,
  ) {}

  async execute(space: string, userId: string | null, input: CreateBlogPostInput): Promise<BlogPostDocument> {
    assertSpace(space);
    const site = isSiteSpace(space);
    const locale = site ? input.locale : null;
    if (site && !(SUPPORTED_LOCALES as readonly string[]).includes(locale ?? '')) {
      throw new BadRequestException('يُرجى اختيار لغة المقالة');
    }

    const count = await this.model.countDocuments({ space, deleted: false });
    if (count >= BLOG_LIMITS.posts) throw new BadRequestException(`الحدّ الأقصى ${BLOG_LIMITS.posts} مقالة في المدوّنة`);

    const content = await this.prepareBlogContentService.execute(space, input);
    const explicit = input.slug?.trim() ? normalizeSlug(input.slug) : null;
    if (input.slug?.trim() && !explicit) throw new BadRequestException('الرابط غير صالح. يُرجى استخدام حروف وأرقام وشُرَط فقط.');
    const base = explicit ?? slugFromTitle(content.title);
    const user = userId ? new Types.ObjectId(userId) : null;

    for (let attempt = 1; attempt <= 20; attempt += 1) {
      const slug = slugCandidate(base, attempt);
      if (await this.taken(space, slug)) continue;
      try {
        return await this.model.create({
          space,
          locale,
          slug,
          ...content,
          ...derivedFields(content),
          createdBy: user,
          updatedBy: user,
        });
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
      }
    }
    throw new BadRequestException('تعذّر إنشاء رابط للمقالة. يُرجى كتابة رابط مختلف.');
  }

  private async taken(space: string, slug: string): Promise<boolean> {
    return Boolean(await this.model.exists({ space, deleted: false, $or: [{ slug }, { previousSlugs: slug }] }));
  }
}
