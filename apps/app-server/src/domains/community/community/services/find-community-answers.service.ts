import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import type { CommunityAnswersPageView } from '../community.views';
import {
  CommunityAnswer,
  CommunityAnswerDocument,
  CommunityComment,
  CommunityCommentDocument,
  CommunityPost,
  CommunityPostDocument,
  CommunityVote,
  CommunityVoteDocument,
} from '../schemas';
import { visibleTo } from '../utils/community.util';
import { ownState } from '../utils/community-view.util';
import { CommunityActorService } from './community-actor.service';
import { PresentCommunityMembersService } from './present-community-members.service';
import { COMMUNITY_LIMITS } from '@academyos/constants';

@Injectable()
export class FindCommunityAnswersService {
  constructor(
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityAnswer.name) private readonly answerModel: Model<CommunityAnswerDocument>,
    @InjectModel(CommunityComment.name) private readonly commentModel: Model<CommunityCommentDocument>,
    @InjectModel(CommunityVote.name) private readonly voteModel: Model<CommunityVoteDocument>,
    private readonly actorService: CommunityActorService,
    private readonly presentMembers: PresentCommunityMembersService,
  ) {}

  async execute(userId: string, postId: string, page = 1): Promise<CommunityAnswersPageView> {
    const actor = await this.actorService.execute(userId, 'read');
    const post = isValidObjectId(postId) ? await this.postModel.findById(new Types.ObjectId(postId)).lean() : null;
    if (!post || !visibleTo(post, actor.memberId)) throw new NotFoundException('المحتوى غير موجود');
    return this.page(post, actor.memberId, page);
  }

  async page(post: CommunityPost & { _id: Types.ObjectId }, viewer: string, page = 1): Promise<CommunityAnswersPageView> {
    const limit = COMMUNITY_LIMITS.pageSize;
    const skip = (Math.max(1, Math.floor(page)) - 1) * limit;
    const me = new Types.ObjectId(viewer);

    const filter = { post: post._id, $or: [{ status: 'published' }, { author: me, status: { $in: ['pending', 'review', 'rejected'] } }] };
    const accepted = post.acceptedAnswer ? await this.answerModel.findOne({ _id: post.acceptedAnswer, status: 'published' }).lean() : null;
    const rest = await this.answerModel
      .find(accepted ? { ...filter, _id: { $ne: accepted._id } } : filter)
      .sort({ official: -1, 'counts.score': -1, createdAt: 1 })
      .skip(accepted && skip ? skip - 1 : skip)
      .limit(limit + 1 - (accepted && !skip ? 1 : 0))
      .lean();
    const rows = accepted && !skip ? [accepted, ...rest] : rest;
    const hasMore = rows.length > limit;
    const answers = rows.slice(0, limit);
    if (!answers.length) return { items: [], hasMore: false };

    const ids = answers.map((row) => row._id);
    const [comments, votes] = await Promise.all([
      this.commentModel
        .find({ answer: { $in: ids }, $or: [{ status: 'published' }, { author: me, status: { $in: ['pending', 'review', 'rejected'] } }] })
        .sort({ createdAt: 1 })
        .lean(),
      this.voteModel.find({ member: me, targetType: 'answer', target: { $in: ids } }).select('target value').lean(),
    ]);
    const members = await this.presentMembers.execute([...answers.map((row) => row.author), ...comments.map((row) => row.author)]);
    const voteOf = new Map(votes.map((vote) => [String(vote.target), vote.value]));

    return {
      hasMore,
      items: answers.map((row) => {
        const mine = String(row.author) === viewer;
        return {
          _id: String(row._id),
          body: row.body,
          author: members.get(String(row.author)) ?? null,
          counts: { up: row.counts?.up ?? 0, down: row.counts?.down ?? 0, score: row.counts?.score ?? 0, comments: row.counts?.comments ?? 0 },
          accepted: Boolean(post.acceptedAnswer && String(post.acceptedAnswer) === String(row._id)),
          official: row.official,
          mine,
          myVote: voteOf.get(String(row._id)) ?? 0,
          createdAt: row.createdAt ?? new Date(),
          editedAt: row.editedAt ?? null,
          own: ownState(row, mine),
          comments: comments
            .filter((comment) => String(comment.answer) === String(row._id))
            .slice(0, COMMUNITY_LIMITS.commentsPerAnswer)
            .map((comment) => {
              const own = String(comment.author) === viewer;
              return {
                _id: String(comment._id),
                body: comment.body,
                author: members.get(String(comment.author)) ?? null,
                mine: own,
                createdAt: comment.createdAt ?? new Date(),
                own: ownState(comment, own),
              };
            }),
        };
      }),
    };
  }
}
