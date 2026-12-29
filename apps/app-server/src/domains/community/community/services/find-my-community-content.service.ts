import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CommunityAnswer, CommunityAnswerDocument, CommunityPost, CommunityPostDocument } from '../schemas';
import { communityExcerpt } from '../utils/community.util';
import { ownState } from '../utils/community-view.util';
import { BuildCommunityCardsService } from './build-community-cards.service';
import { CommunityActorService } from './community-actor.service';
import { COMMUNITY_LIMITS } from '@academyos/constants';

@Injectable()
export class FindMyCommunityContentService {
  constructor(
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityAnswer.name) private readonly answerModel: Model<CommunityAnswerDocument>,
    private readonly actorService: CommunityActorService,
    private readonly buildCards: BuildCommunityCardsService,
  ) {}

  async posts(userId: string, page = 1) {
    const actor = await this.actorService.execute(userId, 'read');
    const limit = COMMUNITY_LIMITS.pageSize;
    const filter = { author: actor.member._id, status: { $ne: 'removed' } };
    const [rows, total] = await Promise.all([
      this.postModel.find(filter).sort({ createdAt: -1 }).skip((Math.max(1, page) - 1) * limit).limit(limit).lean(),
      this.postModel.countDocuments(filter),
    ]);
    return { items: await this.buildCards.execute(rows, actor.memberId), total, hasMore: page * limit < total };
  }

  async answers(userId: string, page = 1) {
    const actor = await this.actorService.execute(userId, 'read');
    const limit = COMMUNITY_LIMITS.pageSize;
    const filter = { author: actor.member._id, status: { $ne: 'removed' } };
    const [rows, total] = await Promise.all([
      this.answerModel.find(filter).sort({ createdAt: -1 }).skip((Math.max(1, page) - 1) * limit).limit(limit).lean(),
      this.answerModel.countDocuments(filter),
    ]);
    const posts = await this.postModel.find({ _id: { $in: rows.map((row) => row.post) } }).select('title status acceptedAnswer').lean();
    const postOf = new Map(posts.map((post) => [String(post._id), post]));
    return {
      total,
      hasMore: page * limit < total,
      items: rows.map((row) => {
        const post = postOf.get(String(row.post));
        return {
          _id: String(row._id),
          excerpt: communityExcerpt(row.body, 180),
          post: post && post.status !== 'removed' ? { _id: String(post._id), title: post.title } : null,
          accepted: Boolean(post?.acceptedAnswer && String(post.acceptedAnswer) === String(row._id)),
          score: row.counts?.score ?? 0,
          createdAt: row.createdAt ?? new Date(),
          own: ownState(row, true)!,
        };
      }),
    };
  }
}
