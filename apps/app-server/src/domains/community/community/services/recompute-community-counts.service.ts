import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  CommunityAnswer,
  CommunityAnswerDocument,
  CommunityComment,
  CommunityCommentDocument,
  CommunityFollow,
  CommunityFollowDocument,
  CommunityMember,
  CommunityMemberDocument,
  CommunityMemberFollow,
  CommunityMemberFollowDocument,
  CommunityPost,
  CommunityPostDocument,
  CommunityVote,
  CommunityVoteDocument,
} from '../schemas';

const oid = (id: unknown) => new Types.ObjectId(String(id));

@Injectable()
export class RecomputeCommunityCountsService {
  constructor(
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityAnswer.name) private readonly answerModel: Model<CommunityAnswerDocument>,
    @InjectModel(CommunityComment.name) private readonly commentModel: Model<CommunityCommentDocument>,
    @InjectModel(CommunityVote.name) private readonly voteModel: Model<CommunityVoteDocument>,
    @InjectModel(CommunityFollow.name) private readonly followModel: Model<CommunityFollowDocument>,
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    @InjectModel(CommunityMemberFollow.name) private readonly memberFollowModel: Model<CommunityMemberFollowDocument>,
  ) {}

  async follows(memberId: unknown): Promise<{ followers: number; following: number }> {
    const _id = oid(memberId);
    const [followers, following] = await Promise.all([
      this.memberFollowModel.countDocuments({ following: _id }),
      this.memberFollowModel.countDocuments({ follower: _id }),
    ]);
    await this.memberModel.updateOne({ _id }, { $set: { counts: { followers, following } } });
    return { followers, following };
  }

  async votes(targetType: 'post' | 'answer', target: unknown) {
    const [row] = await this.voteModel.aggregate<{ up: number; down: number }>([
      { $match: { targetType, target: oid(target) } },
      { $group: { _id: null, up: { $sum: { $cond: [{ $eq: ['$value', 1] }, 1, 0] } }, down: { $sum: { $cond: [{ $eq: ['$value', -1] }, 1, 0] } } } },
    ]);
    const up = row?.up ?? 0;
    const down = row?.down ?? 0;
    const model = (targetType === 'post' ? this.postModel : this.answerModel) as Model<CommunityPostDocument | CommunityAnswerDocument>;
    await model.updateOne({ _id: oid(target) }, { $set: { 'counts.up': up, 'counts.down': down, 'counts.score': up - down } });
    return { up, down, score: up - down };
  }

  async post(postId: unknown): Promise<void> {
    const _id = oid(postId);
    const [answers, followers, latest, post] = await Promise.all([
      this.answerModel.countDocuments({ post: _id, status: 'published' }),
      this.followModel.countDocuments({ post: _id }),
      this.answerModel.findOne({ post: _id, status: 'published' }).sort({ publishedAt: -1 }).select('publishedAt').lean(),
      this.postModel.findById(_id).select('publishedAt createdAt').lean(),
    ]);
    if (!post) return;
    const base = post.publishedAt ?? post.createdAt ?? new Date();
    const last = latest?.publishedAt && latest.publishedAt > base ? latest.publishedAt : base;
    await this.postModel.updateOne({ _id }, { $set: { 'counts.answers': answers, 'counts.followers': followers, lastActivityAt: last } });
  }

  async answer(answerId: unknown): Promise<void> {
    const _id = oid(answerId);
    const comments = await this.commentModel.countDocuments({ answer: _id, status: 'published' });
    await this.answerModel.updateOne({ _id }, { $set: { 'counts.comments': comments } });
  }

  async member(memberId: unknown): Promise<void> {
    const author = oid(memberId);
    const [posts, answerIds] = await Promise.all([
      this.postModel.countDocuments({ author, status: 'published' }),
      this.answerModel.find({ author, status: 'published' }).distinct('_id'),
    ]);
    const accepted = answerIds.length ? await this.postModel.countDocuments({ acceptedAnswer: { $in: answerIds }, status: 'published' }) : 0;
    await this.memberModel.updateOne({ _id: author }, { $set: { stats: { posts, answers: answerIds.length, accepted } } });
  }
}
