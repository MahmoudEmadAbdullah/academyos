import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { isSiteSpace } from 'src/shared/constants';
import { BlogAuthor, BlogAuthorDocument } from '../schemas/blog-author.schema';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { normalizeImageRef, safeHref } from '../utils/blog-body.util';
import { normalizeSlug } from '../utils/blog-post.util';
import { assertSpace, objectIdOr404 } from '../utils/blog-space.util';
import { BLOG_LIMITS } from '@academyos/constants';
import { BlogErrorCode } from '@academyos/enums';

export interface SaveBlogAuthorInput {
  id?: string | null;
  name: string;
  slug?: string | null;
  title?: string | null;
  bio?: string | null;
  avatar?: string | null;
  links?: { label: string; href: string }[] | null;
}

const line = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const text = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/\r\n/g, '\n').trim().replace(/\n{3,}/g, '\n\n').slice(0, max) : '');

@Injectable()
export class SaveBlogAuthorService {
  constructor(
    @InjectModel(BlogAuthor.name) private readonly model: Model<BlogAuthorDocument>,
    @InjectModel(BlogPost.name) private readonly postModel: Model<BlogPostDocument>,
  ) {}

  async execute(space: string, userId: string | null, input: SaveBlogAuthorInput): Promise<BlogAuthorDocument> {
    assertSpace(space);
    const name = line(input.name, BLOG_LIMITS.authorName);
    if (!name) throw new BadRequestException('يُرجى كتابة اسم الكاتب');

    const existing = input.id ? await this.model.findOne({ _id: objectIdOr404(input.id, 'الكاتب غير موجود'), space }) : null;
    if (input.id && !existing) throw new NotFoundException('الكاتب غير موجود');
    if (!existing && (await this.model.countDocuments({ space })) >= BLOG_LIMITS.authors) {
      throw new BadRequestException(`الحدّ الأقصى ${BLOG_LIMITS.authors} كاتبًا`);
    }

    const slug = input.slug?.trim() ? normalizeSlug(input.slug) : (existing?.slug ?? normalizeSlug(name) ?? `author-${Date.now().toString(36)}`);
    if (!slug) throw new BadRequestException('الرابط غير صالح. يُرجى استخدام حروف وأرقام وشُرَط فقط.');

    const links = (input.links ?? [])
      .map((link) => ({ label: line(link?.label, BLOG_LIMITS.ctaLabel), href: safeHref(link?.href) }))
      .filter((link): link is { label: string; href: string } => Boolean(link.label && link.href && /^https?:/.test(link.href)))
      .slice(0, BLOG_LIMITS.authorLinks);

    const values = {
      name,
      slug,
      title: line(input.title, BLOG_LIMITS.authorTitle),
      bio: text(input.bio, BLOG_LIMITS.authorBio),
      avatar: normalizeImageRef(input.avatar, isSiteSpace(space)),
      links,
    };

    try {
      if (existing) {
        existing.set(values);
        return await existing.save();
      }
      return await this.model.create({ space, ...values, user: userId ? new Types.ObjectId(userId) : null });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new ConflictException({ code: BlogErrorCode.SLUG_TAKEN, message: 'يوجد كاتب آخر بالرابط نفسه' });
      throw error;
    }
  }

  async delete(space: string, id: string): Promise<void> {
    assertSpace(space);
    const author = await this.model.findOne({ _id: objectIdOr404(id, 'الكاتب غير موجود'), space });
    if (!author) throw new NotFoundException('الكاتب غير موجود');
    await Promise.all([
      this.postModel.updateMany({ space, author: author._id }, { $set: { author: null }, $inc: { revision: 1 } }),
      this.postModel.updateMany({ space, 'draft.author': author._id }, { $set: { 'draft.author': null } }),
    ]);
    await this.model.deleteOne({ _id: author._id, space });
  }
}
