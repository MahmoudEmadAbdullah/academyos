import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { isSiteSpace } from 'src/shared/constants';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { normalizeSlug } from '../utils/blog-post.util';
import { assertSpace, objectIdOr404 } from '../utils/blog-space.util';
import { BLOG_LIMITS } from '@academyos/constants';
import { BlogErrorCode } from '@academyos/enums';

@Injectable()
export class UpdateBlogPostSettingsService {
  constructor(@InjectModel(BlogPost.name) private readonly model: Model<BlogPostDocument>) {}

  async changeSlug(space: string, id: string, value: string): Promise<BlogPostDocument> {
    const post = await this.load(space, id);
    const slug = normalizeSlug(value);
    if (!slug) throw new BadRequestException('الرابط غير صالح. يُرجى استخدام حروف وأرقام وشُرَط فقط.');
    if (slug === post.slug) return post;

    const other = await this.model.exists({ space, deleted: false, _id: { $ne: post._id }, $or: [{ slug }, { previousSlugs: slug }] });
    if (other) throw new ConflictException({ code: BlogErrorCode.SLUG_TAKEN, message: 'هذا الرابط مستخدم لمقالة أخرى' });

    const keepOld = Boolean(post.firstPublishedAt || post.publishedAt);
    const previous = [...(keepOld ? [post.slug] : []), ...post.previousSlugs.filter((item) => item !== slug && item !== post.slug)].slice(
      0,
      BLOG_LIMITS.previousSlugs,
    );
    try {
      const saved = await this.model.findOneAndUpdate(
        { _id: post._id, space, deleted: false },
        { $set: { slug, previousSlugs: previous }, $inc: { revision: 1 } },
        { new: true },
      );
      if (!saved) throw new NotFoundException('المقالة غير موجودة');
      return saved;
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException({ code: BlogErrorCode.SLUG_TAKEN, message: 'هذا الرابط مستخدم لمقالة أخرى' });
      }
      throw error;
    }
  }

  async setFeatured(space: string, id: string, featured: boolean): Promise<BlogPostDocument> {
    const post = await this.load(space, id);
    post.featured = featured;
    await post.save();
    return post;
  }

  async linkTranslation(space: string, id: string, otherId: string | null): Promise<BlogPostDocument> {
    if (!isSiteSpace(space)) throw new BadRequestException('ربط الترجمة لمدوّنة أكاديمي أو إس فقط');
    const post = await this.load(space, id);
    const previous = post.translationOf;

    if (!otherId) {
      await this.model.updateMany({ space, _id: { $in: [post._id, previous].filter(Boolean) } }, { $set: { translationOf: null } });
      return (await this.load(space, id))!;
    }

    const other = await this.load(space, otherId);
    if (String(other._id) === String(post._id)) throw new BadRequestException('لا يمكن ربط المقالة بنفسها');
    if (other.locale === post.locale) throw new BadRequestException('يجب أن تكون المقالة المرتبطة بلغة مختلفة');

    const stale = [previous, other.translationOf].filter((item): item is Types.ObjectId => Boolean(item));
    if (stale.length) await this.model.updateMany({ space, _id: { $in: stale } }, { $set: { translationOf: null } });
    await this.model.updateOne({ _id: post._id, space }, { $set: { translationOf: other._id } });
    await this.model.updateOne({ _id: other._id, space }, { $set: { translationOf: post._id } });
    return this.load(space, id);
  }

  private async load(space: string, id: string): Promise<BlogPostDocument> {
    assertSpace(space);
    const post = await this.model.findOne({ _id: objectIdOr404(id), space, deleted: false });
    if (!post) throw new NotFoundException('المقالة غير موجودة');
    return post;
  }
}
