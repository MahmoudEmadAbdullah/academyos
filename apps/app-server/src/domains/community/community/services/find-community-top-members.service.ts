import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CommunityAnswer, CommunityAnswerDocument, CommunityMemberFollow, CommunityMemberFollowDocument, CommunityPost, CommunityPostDocument } from '../schemas';
import { CommunityActorService } from './community-actor.service';
import { PresentCommunityMembersService, type PublicCommunityMember } from './present-community-members.service';

const WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

@Injectable()
export class FindCommunityTopMembersService {
  constructor(
    @InjectModel(CommunityAnswer.name) private readonly answerModel: Model<CommunityAnswerDocument>,
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityMemberFollow.name) private readonly followModel: Model<CommunityMemberFollowDocument>,
    private readonly actorService: CommunityActorService,
    private readonly presentMembers: PresentCommunityMembersService,
  ) {}

  async execute(userId: string, limit = 5): Promise<Array<{ member: PublicCommunityMember; points: number; following: boolean }>> {
    const actor = await this.actorService.execute(userId, 'read');
    const since = new Date(Date.now() - WINDOW_MS);
    const answers = await this.answerModel.find({ status: 'published', publishedAt: { $gte: since } }).select('author counts.score').lean();
    if (!answers.length) return [];
    const accepted = new Set(
      (await this.postModel.find({ status: 'published', acceptedAnswer: { $in: answers.map((row) => row._id) } }).distinct('acceptedAnswer')).map(String),
    );

    const points = new Map<string, number>();
    for (const row of answers) {
      const key = String(row.author);
      if (key === actor.memberId) continue;
      points.set(key, (points.get(key) ?? 0) + 1 + (accepted.has(String(row._id)) ? 3 : 0) + Math.max(0, row.counts?.score ?? 0));
    }
    const top = [...points].sort((a, b) => b[1] - a[1]).slice(0, limit);
    const ids = top.map(([id]) => new Types.ObjectId(id));
    const [members, followed] = await Promise.all([
      this.presentMembers.execute(ids),
      this.followModel.find({ follower: actor.member._id, following: { $in: ids } }).distinct('following'),
    ]);
    const mine = new Set(followed.map(String));
    return top
      .map(([id, value]) => ({ member: members.get(id)!, points: value, following: mine.has(id) }))
      .filter((row) => Boolean(row.member));
  }
}
