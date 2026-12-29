import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { CommunityAnswer, CommunityAnswerDocument, CommunityCategory, CommunityCategoryDocument, CommunityPost, CommunityPostDocument } from '../schemas';
import { normalizeCommunityBody } from '../utils/community.util';
import { CheckCommunityRateService } from './check-community-rate.service';
import { CommunityActorService } from './community-actor.service';
import { QueueCommunityModerationService } from './queue-community-moderation.service';
import { COMMUNITY_LIMITS } from '@academyos/constants';

export interface SaveCommunityAnswerInput {
  id?: string | null;
  post?: string | null;
  body: string;
}

@Injectable()
export class SaveCommunityAnswerService {
  constructor(
    @InjectModel(CommunityAnswer.name) private readonly answerModel: Model<CommunityAnswerDocument>,
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityCategory.name) private readonly categoryModel: Model<CommunityCategoryDocument>,
    private readonly actorService: CommunityActorService,
    private readonly rate: CheckCommunityRateService,
    private readonly queue: QueueCommunityModerationService,
  ) {}

  async execute(userId: string, input: SaveCommunityAnswerInput): Promise<CommunityAnswerDocument> {
    const actor = await this.actorService.execute(userId, 'write', { allowInactive: true });
    const body = normalizeCommunityBody(input.body);
    if (body.length < COMMUNITY_LIMITS.answer.min || body.length > COMMUNITY_LIMITS.answer.max) {
      throw new BadRequestException(`يجب أن تكون الإجابة بين ${COMMUNITY_LIMITS.answer.min} و${COMMUNITY_LIMITS.answer.max} حرف`);
    }

    if (!input.id) {
      const post = input.post && isValidObjectId(input.post) ? await this.postModel.findById(new Types.ObjectId(input.post)) : null;
      if (!post || post.status !== 'published') throw new NotFoundException('المحتوى غير موجود');
      if (post.locked) throw new ForbiddenException('هذا النقاش مغلق ولا يقبل إجابات جديدة');
      if (post.kind === 'announcement' && !actor.access.staff) throw new ForbiddenException('الإعلانات لا تقبل إجابات');
      await this.subscription(actor, post.category);
      await this.rate.execute(actor, 'answer');
      const answer = await this.answerModel.create({ post: post._id, author: actor.member._id, body, status: 'pending' });
      await this.queue.execute('answer', answer._id, { staff: actor.access.staff });
      return (await this.answerModel.findById(answer._id))!;
    }

    const answer = isValidObjectId(input.id) ? await this.answerModel.findById(new Types.ObjectId(input.id)) : null;
    if (!answer || answer.status === 'removed') throw new NotFoundException('المحتوى غير موجود');
    if (String(answer.author) !== actor.memberId) throw new ForbiddenException('لا يمكنك تعديل محتوى لا تملكه');
    if (answer.status === 'hidden') throw new ForbiddenException('لا يمكن تعديل محتوى أخفاه فريق الإشراف');
    await this.subscription(actor, (await this.postModel.findById(answer.post).select('category').lean())?.category);
    if (answer.editCount >= COMMUNITY_LIMITS.edits) throw new BadRequestException('وصلت إلى الحدّ الأقصى لتعديل هذه المشاركة');
    if (body === answer.body) return answer;

    if (answer.status === 'published') {
      await this.answerModel.updateOne(
        { _id: answer._id },
        { $set: { revision: { title: null, body, state: 'pending', moderation: {}, at: new Date() } }, $inc: { editCount: 1 } },
      );
      await this.queue.execute('answer', answer._id, { staff: actor.access.staff, revision: true });
    } else {
      await this.answerModel.updateOne({ _id: answer._id }, { $set: { body, status: 'pending', moderation: {}, appealedAt: null }, $inc: { editCount: 1 } });
      await this.queue.execute('answer', answer._id, { staff: actor.access.staff });
    }
    return (await this.answerModel.findById(answer._id))!;
  }

  private async subscription(actor: Parameters<CommunityActorService['assertSubscription']>[0], category: unknown) {
    const row = category ? await this.categoryModel.findById(category).select('openToInactive').lean() : null;
    this.actorService.assertSubscription(actor, Boolean(row?.openToInactive));
  }
}
