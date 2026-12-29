import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { CommunityAnswer, CommunityAnswerDocument, CommunityPost, CommunityPostDocument } from '../schemas';
import { communityExcerpt } from '../utils/community.util';
import { CommunityActorService } from './community-actor.service';
import { COMMUNITY_LIMITS } from '@academyos/constants';

@Injectable()
export class FindCommunityMemberAnswersService {
  constructor(
    @InjectModel(CommunityAnswer.name) private readonly answerModel: Model<CommunityAnswerDocument>,
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    private readonly actorService: CommunityActorService,
  ) {}

  async execute(userId: string, memberId: string, page = 1) {
    await this.actorService.execute(userId, 'read');
    if (!isValidObjectId(memberId)) return { items: [], hasMore: false };
    const limit = COMMUNITY_LIMITS.pageSize;
    const visiblePosts = await this.postModel.find({ status: 'published' }).where('_id').in(await this.answerModel.find({ author: new Types.ObjectId(memberId), status: 'published' }).distinct('post')).select('title acceptedAnswer').lean();
    const postOf = new Map(visiblePosts.map((post) => [String(post._id), post]));
    const filter = { author: new Types.ObjectId(memberId), status: 'published', post: { $in: visiblePosts.map((post) => post._id) } };
    const rows = await this.answerModel
      .find(filter)
      .sort({ 'counts.score': -1, publishedAt: -1 })
      .skip((Math.max(1, page) - 1) * limit)
      .limit(limit + 1)
      .lean();
    return {
      hasMore: rows.length > limit,
      items: rows.slice(0, limit).map((row) => {
        const post = postOf.get(String(row.post))!;
        return {
          _id: String(row._id),
          excerpt: communityExcerpt(row.body, 220),
          post: { _id: String(post._id), title: post.title },
          accepted: Boolean(post.acceptedAnswer && String(post.acceptedAnswer) === String(row._id)),
          official: row.official,
          score: row.counts?.score ?? 0,
          createdAt: row.publishedAt ?? row.createdAt ?? new Date(),
        };
      }),
    };
  }
}
