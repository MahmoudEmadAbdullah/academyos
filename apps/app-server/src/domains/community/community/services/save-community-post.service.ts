import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { type SupportedLocale } from 'src/shared/constants';
import {
  CommunityCategory,
  CommunityCategoryDocument,
  CommunityFollow,
  CommunityFollowDocument,
  CommunityPost,
  CommunityPostDocument,
  CommunityTag,
  CommunityTagDocument,
} from '../schemas';
import { normalizeCommunityBody, normalizeCommunityLine } from '../utils/community.util';
import { CheckCommunityRateService } from './check-community-rate.service';
import { CommunityActorService } from './community-actor.service';
import { QueueCommunityModerationService } from './queue-community-moderation.service';
import { RecomputeCommunityCountsService } from './recompute-community-counts.service';
import { COMMUNITY_LIMITS } from '@academyos/constants';

export interface SaveCommunityPostInput {
  id?: string | null;
  category: string;
  title: string;
  body: string;
  tags?: string[] | null;
  locale: SupportedLocale;
}

@Injectable()
export class SaveCommunityPostService {
  constructor(
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityCategory.name) private readonly categoryModel: Model<CommunityCategoryDocument>,
    @InjectModel(CommunityTag.name) private readonly tagModel: Model<CommunityTagDocument>,
    @InjectModel(CommunityFollow.name) private readonly followModel: Model<CommunityFollowDocument>,
    private readonly actorService: CommunityActorService,
    private readonly rate: CheckCommunityRateService,
    private readonly queue: QueueCommunityModerationService,
    private readonly recompute: RecomputeCommunityCountsService,
  ) {}

  async execute(userId: string, input: SaveCommunityPostInput): Promise<CommunityPostDocument> {
    const actor = await this.actorService.execute(userId, 'write', { allowInactive: true });
    const title = normalizeCommunityLine(input.title);
    const body = normalizeCommunityBody(input.body);
    if (title.length < COMMUNITY_LIMITS.title.min || title.length > COMMUNITY_LIMITS.title.max) {
      throw new BadRequestException(`يجب أن يكون العنوان بين ${COMMUNITY_LIMITS.title.min} و${COMMUNITY_LIMITS.title.max} حرفًا`);
    }
    if (body.length < COMMUNITY_LIMITS.body.min || body.length > COMMUNITY_LIMITS.body.max) {
      throw new BadRequestException(`يجب أن يكون النصّ بين ${COMMUNITY_LIMITS.body.min} و${COMMUNITY_LIMITS.body.max} حرف`);
    }
    const tags = await this.tags(input.tags);

    if (!input.id) {
      const category = await this.category(input.category, actor.access.staff);
      this.actorService.assertSubscription(actor, category.openToInactive);
      await this.rate.execute(actor, 'post');
      const post = await this.postModel.create({
        author: actor.member._id,
        category: category._id,
        kind: category.kind,
        title,
        body,
        tags,
        locale: input.locale,
        status: 'pending',
        featureStatus: category.kind === 'feature' ? 'open' : null,
        lastActivityAt: new Date(),
      });
      await this.followModel.updateOne({ member: actor.member._id, post: post._id }, { $setOnInsert: { member: actor.member._id, post: post._id } }, { upsert: true });
      await this.recompute.post(post._id);
      await this.queue.execute('post', post._id, { staff: actor.access.staff });
      return (await this.postModel.findById(post._id))!;
    }

    const post = isValidObjectId(input.id) ? await this.postModel.findById(new Types.ObjectId(input.id)) : null;
    if (!post || post.status === 'removed') throw new NotFoundException('المحتوى غير موجود');
    if (String(post.author) !== actor.memberId) throw new ForbiddenException('لا يمكنك تعديل محتوى لا تملكه');
    if (post.status === 'hidden') throw new ForbiddenException('لا يمكن تعديل محتوى أخفاه فريق الإشراف');
    if (post.editCount >= COMMUNITY_LIMITS.edits) throw new BadRequestException('وصلت إلى الحدّ الأقصى لتعديل هذه المشاركة');
    const current = await this.categoryModel.findById(post.category).select('openToInactive').lean();
    this.actorService.assertSubscription(actor, Boolean(current?.openToInactive));

    if (post.status === 'published') {
      const same = title === post.title && body === post.body && tags.join() === post.tags.join();
      if (same) return post;
      await this.postModel.updateOne(
        { _id: post._id },
        { $set: { revision: { title, body, tags, state: 'pending', moderation: {}, at: new Date() } }, $inc: { editCount: 1 } },
      );
      await this.queue.execute('post', post._id, { staff: actor.access.staff, revision: true });
    } else {
      const category = await this.category(input.category, actor.access.staff);
      await this.postModel.updateOne(
        { _id: post._id },
        {
          $set: { title, body, tags, category: category._id, kind: category.kind, status: 'pending', moderation: {}, appealedAt: null },
          $inc: { editCount: 1 },
        },
      );
      await this.queue.execute('post', post._id, { staff: actor.access.staff });
    }
    return (await this.postModel.findById(post._id))!;
  }

  private async category(key: string, staff: boolean): Promise<CommunityCategoryDocument> {
    const category = await this.categoryModel.findOne({ key: String(key ?? ''), hidden: false });
    if (!category) throw new BadRequestException('يُرجى اختيار قسم صحيح');
    if (category.staffOnly && !staff) throw new ForbiddenException('هذا القسم مخصّص لفريق أكاديمي أو إس');
    return category;
  }

  private async tags(keys?: string[] | null): Promise<string[]> {
    const unique = [...new Set((keys ?? []).map((key) => String(key).trim()).filter(Boolean))];
    if (unique.length > COMMUNITY_LIMITS.tags) throw new BadRequestException(`يمكنك اختيار ${COMMUNITY_LIMITS.tags} وسوم بحدّ أقصى`);
    if (!unique.length) return [];
    const found = await this.tagModel.countDocuments({ key: { $in: unique }, hidden: false });
    if (found !== unique.length) throw new BadRequestException('أحد الوسوم المختارة غير متاح');
    return unique;
  }
}
