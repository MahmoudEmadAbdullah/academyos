import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BLOG_TRASH_DAYS } from 'src/shared/constants';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { slugCandidate } from '../utils/blog-post.util';
import { assertSpace, objectIdOr404 } from '../utils/blog-space.util';
import { RecomputeBlogCountsService } from './recompute-blog-counts.service';
import { BLOG_LIMITS } from '@academyos/constants';

const TRASH_MS = BLOG_TRASH_DAYS * 24 * 60 * 60 * 1000;

@Injectable()
export class DeleteBlogPostsService {
  constructor(
    @InjectModel(BlogPost.name) private readonly model: Model<BlogPostDocument>,
    private readonly recomputeBlogCountsService: RecomputeBlogCountsService,
  ) {}

  async execute(space: string, ids: string[]): Promise<{ deleted: number; hadPublished: boolean }> {
    assertSpace(space);
    const unique = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
    if (!unique.length) return { deleted: 0, hadPublished: false };
    if (unique.length > BLOG_LIMITS.bulk) throw new BadRequestException(`الحدّ الأقصى ${BLOG_LIMITS.bulk} مقالة في المرّة`);

    const filter = { space, deleted: false, _id: { $in: unique.map((id) => new Types.ObjectId(id)) } };
    const hadPublished = Boolean(await this.model.exists({ ...filter, publishedAt: { $ne: null, $lte: new Date() } }));
    const result = await this.model.updateMany(filter, { $set: { deleted: true, deletedAt: new Date(), featured: false }, $inc: { revision: 1 } });
    if (hadPublished) await this.recomputeBlogCountsService.execute(space);
    return { deleted: result.modifiedCount, hadPublished };
  }

  async restore(space: string, id: string): Promise<BlogPostDocument> {
    assertSpace(space);
    const post = await this.model.findOne({ _id: objectIdOr404(id), space, deleted: true });
    if (!post || !post.deletedAt || Date.now() - post.deletedAt.getTime() > TRASH_MS) throw new NotFoundException('المقالة غير موجودة');

    for (let attempt = 1; attempt <= 20; attempt += 1) {
      const slug = slugCandidate(post.slug, attempt);
      const taken = await this.model.exists({ space, deleted: false, $or: [{ slug }, { previousSlugs: slug }] });
      if (taken) continue;
      try {
        const restored = await this.model.findOneAndUpdate(
          { _id: post._id, space, deleted: true },
          { $set: { deleted: false, deletedAt: null, slug, publishedAt: null, announcedAt: null }, $inc: { revision: 1 } },
          { new: true },
        );
        if (!restored) throw new NotFoundException('المقالة غير موجودة');
        return restored;
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
      }
    }
    throw new BadRequestException('تعذّر استرجاع المقالة. يُرجى المحاولة مرة أخرى.');
  }

  static trashFilter(now = new Date()) {
    return { deleted: true, deletedAt: { $gte: new Date(now.getTime() - TRASH_MS) } };
  }
}
