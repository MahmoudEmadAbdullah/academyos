import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BlogPost, BlogPostContent, BlogPostDocument } from '../schemas/blog-post.schema';
import { postState } from '../utils/blog-post.util';
import { assertSpace, objectIdOr404 } from '../utils/blog-space.util';
import { derivedFields } from './create-blog-post.service';
import { assertPublishable } from './prepare-blog-content.service';
import { RecomputeBlogCountsService } from './recompute-blog-counts.service';
import { BlogErrorCode, BlogPostState } from '@academyos/enums';

const MAX_SCHEDULE_MS = 366 * 24 * 60 * 60 * 1000;

const CONTENT_KEYS = ['title', 'excerpt', 'cover', 'body', 'category', 'author', 'tags', 'seo'] as const;

const readerText = (content: Pick<BlogPostContent, 'title' | 'body'>) => JSON.stringify([content.title, content.body]);

export interface PublishResult {
  post: BlogPostDocument;
  visibleChanged: boolean;
}

@Injectable()
export class PublishBlogPostService {
  constructor(
    @InjectModel(BlogPost.name) private readonly model: Model<BlogPostDocument>,
    private readonly recomputeBlogCountsService: RecomputeBlogCountsService,
  ) {}

  async execute(space: string, id: string, userId: string | null, revision: number, at?: Date | null): Promise<PublishResult> {
    const post = await this.load(space, id);
    const now = new Date();
    if (at && Number.isNaN(at.getTime())) throw new BadRequestException('ميعاد النشر غير صالح');
    if (at && at.getTime() <= now.getTime()) throw new BadRequestException('يجب أن يكون ميعاد الجدولة في المستقبل');
    if (at && at.getTime() - now.getTime() > MAX_SCHEDULE_MS) throw new BadRequestException('لا يمكن جدولة مقالة بعد أكثر من سنة');

    const content = this.contentOf(post);
    assertPublishable(content);

    const wasState = postState(post.publishedAt, now);
    const publishedAt = at ?? (wasState === BlogPostState.PUBLISHED ? post.publishedAt! : now);
    const goesLiveNow = publishedAt.getTime() <= now.getTime();
    const textChanged = readerText(content) !== readerText(post);

    const $set: Record<string, unknown> = {
      ...content,
      ...derivedFields(content),
      draft: null,
      publishedAt,
      updatedBy: userId ? new Types.ObjectId(userId) : null,
      announcedAt: goesLiveNow ? now : null,
    };
    if (goesLiveNow && !post.firstPublishedAt) $set.firstPublishedAt = now;
    if (textChanged || !post.contentUpdatedAt) $set.contentUpdatedAt = goesLiveNow ? now : publishedAt;

    const saved = await this.write(post, revision, { $set });
    const visibleChanged = wasState === BlogPostState.PUBLISHED || goesLiveNow;
    if (visibleChanged) await this.recomputeBlogCountsService.execute(post.space);
    return { post: saved, visibleChanged };
  }

  async unpublish(space: string, id: string, userId: string | null, revision: number): Promise<PublishResult> {
    const post = await this.load(space, id);
    const wasPublished = postState(post.publishedAt) === BlogPostState.PUBLISHED;
    const content = this.contentOf(post);
    const $set: Record<string, unknown> = {
      ...content,
      ...derivedFields(content),
      draft: null,
      publishedAt: null,
      announcedAt: null,
      updatedBy: userId ? new Types.ObjectId(userId) : null,
    };
    const saved = await this.write(post, revision, { $set });
    if (wasPublished) await this.recomputeBlogCountsService.execute(post.space);
    return { post: saved, visibleChanged: wasPublished };
  }

  async discardDraft(space: string, id: string, revision: number): Promise<BlogPostDocument> {
    const post = await this.load(space, id);
    if (!post.draft) return post;
    return this.write(post, revision, { $set: { draft: null } });
  }

  private async load(space: string, id: string): Promise<BlogPostDocument> {
    assertSpace(space);
    const post = await this.model.findOne({ _id: objectIdOr404(id), space, deleted: false });
    if (!post) throw new NotFoundException('المقالة غير موجودة');
    return post;
  }

  private contentOf(post: BlogPostDocument): BlogPostContent {
    const source = (post.draft ?? post) as BlogPostContent;
    return Object.fromEntries(CONTENT_KEYS.map((key) => [key, source[key] ?? (key === 'tags' || key === 'body' ? [] : key === 'seo' ? {} : key === 'excerpt' ? '' : null)])) as unknown as BlogPostContent;
  }

  private async write(post: BlogPostDocument, revision: number, update: Record<string, unknown>): Promise<BlogPostDocument> {
    const saved = await this.model.findOneAndUpdate(
      { _id: post._id, space: post.space, deleted: false, revision },
      { ...update, $inc: { revision: 1 } },
      { new: true },
    );
    if (!saved) {
      throw new ConflictException({
        code: BlogErrorCode.DRAFT_CONFLICT,
        message: 'تم تعديل المقالة من مكان آخر بعد فتحها. يُرجى تحديث الصفحة لرؤية آخر نسخة.',
      });
    }
    return saved;
  }
}
