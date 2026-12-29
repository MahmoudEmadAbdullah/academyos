import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { COMMUNITY_DOWNVOTE_MIN_CONTRIBUTIONS } from 'src/shared/constants';
import { CommunityAnswerDocument, CommunityVote, CommunityVoteDocument } from '../schemas';
import { voteRefusal } from '../utils/community.util';
import { CheckCommunityRateService } from './check-community-rate.service';
import { CommunityActorService } from './community-actor.service';
import { CommunityTargetsService } from './community-targets.service';
import { RecomputeCommunityCountsService } from './recompute-community-counts.service';

@Injectable()
export class VoteCommunityService {
  constructor(
    @InjectModel(CommunityVote.name) private readonly voteModel: Model<CommunityVoteDocument>,
    private readonly actorService: CommunityActorService,
    private readonly targets: CommunityTargetsService,
    private readonly rate: CheckCommunityRateService,
    private readonly recompute: RecomputeCommunityCountsService,
  ) {}

  async execute(userId: string, input: { type: 'post' | 'answer'; id: string; value: number }) {
    if (![1, 0, -1].includes(input.value)) throw new BadRequestException('قيمة التصويت غير صالحة');
    const value = input.value as -1 | 0 | 1;
    const actor = await this.actorService.execute(userId, 'write');
    const row = await this.targets.find(input.type, input.id);

    const post = input.type === 'post' ? row : await this.targets.posts.findById((row as CommunityAnswerDocument).post).select('status').lean();
    if (row.status !== 'published' || post?.status !== 'published') throw new NotFoundException('المحتوى غير موجود');

    const contributions = (actor.member.stats?.posts ?? 0) + (actor.member.stats?.answers ?? 0);
    const refusal = voteRefusal({ voter: actor.memberId, author: row.author, value, contributions, staff: actor.access.staff });
    if (refusal === 'OWN_CONTENT') throw new ForbiddenException({ code: 'COMMUNITY_OWN_CONTENT', message: 'لا يمكنك التصويت على مشاركتك' });
    if (refusal === 'DOWNVOTE_LOCKED') {
      throw new ForbiddenException({
        code: 'COMMUNITY_DOWNVOTE_LOCKED',
        message: 'يُتاح التصويت السلبي بعد عشر مشاركات منشورة',
        details: { required: COMMUNITY_DOWNVOTE_MIN_CONTRIBUTIONS, current: contributions },
      });
    }

    const filter = { member: actor.member._id, targetType: input.type, target: row._id as Types.ObjectId };
    if (value === 0) {
      await this.voteModel.deleteOne(filter);
    } else {
      await this.rate.execute(actor, 'vote');
      try {
        await this.voteModel.updateOne(filter, { $set: { value }, $setOnInsert: filter }, { upsert: true });
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
        await this.voteModel.updateOne(filter, { $set: { value } });
      }
    }

    const counts = await this.recompute.votes(input.type, row._id);
    return { ...counts, myVote: value };
  }
}
