import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import {
  CommunityAnswer,
  CommunityAnswerDocument,
  CommunityCategory,
  CommunityCategoryDocument,
  CommunityComment,
  CommunityCommentDocument,
  CommunityPost,
  CommunityPostDocument,
} from '../schemas';
import { normalizeCommunityBody } from '../utils/community.util';
import { CheckCommunityRateService } from './check-community-rate.service';
import { CommunityActorService } from './community-actor.service';
import { QueueCommunityModerationService } from './queue-community-moderation.service';
import { COMMUNITY_LIMITS } from '@academyos/constants';

@Injectable()
export class SaveCommunityCommentService {
  constructor(
    @InjectModel(CommunityComment.name) private readonly commentModel: Model<CommunityCommentDocument>,
    @InjectModel(CommunityAnswer.name) private readonly answerModel: Model<CommunityAnswerDocument>,
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityCategory.name) private readonly categoryModel: Model<CommunityCategoryDocument>,
    private readonly actorService: CommunityActorService,
    private readonly rate: CheckCommunityRateService,
    private readonly queue: QueueCommunityModerationService,
  ) {}

  async execute(userId: string, input: { answer: string; body: string }): Promise<CommunityCommentDocument> {
    const actor = await this.actorService.execute(userId, 'write', { allowInactive: true });
    const body = normalizeCommunityBody(input.body);
    if (body.length < COMMUNITY_LIMITS.comment.min || body.length > COMMUNITY_LIMITS.comment.max) {
      throw new BadRequestException(`يجب أن يكون التعليق بين ${COMMUNITY_LIMITS.comment.min} و${COMMUNITY_LIMITS.comment.max} حرف`);
    }
    const answer = isValidObjectId(input.answer) ? await this.answerModel.findById(new Types.ObjectId(input.answer)) : null;
    const post = answer ? await this.postModel.findById(answer.post).select('status locked category') : null;
    if (!answer || answer.status !== 'published' || !post || post.status !== 'published') throw new NotFoundException('المحتوى غير موجود');
    if (post.locked) throw new ForbiddenException('هذا النقاش مغلق ولا يقبل إجابات جديدة');
    const category = await this.categoryModel.findById(post.category).select('openToInactive').lean();
    this.actorService.assertSubscription(actor, Boolean(category?.openToInactive));

    await this.rate.execute(actor, 'comment');
    const comment = await this.commentModel.create({ answer: answer._id, post: answer.post, author: actor.member._id, body, status: 'pending' });
    await this.queue.execute('comment', comment._id, { staff: actor.access.staff });
    return (await this.commentModel.findById(comment._id))!;
  }
}
