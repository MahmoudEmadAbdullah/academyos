import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { COMMUNITY_RATE } from 'src/shared/constants';
import {
  CommunityAnswer,
  CommunityAnswerDocument,
  CommunityComment,
  CommunityCommentDocument,
  CommunityMemberFollow,
  CommunityMemberFollowDocument,
  CommunityPost,
  CommunityPostDocument,
  CommunityReport,
  CommunityReportDocument,
  CommunityVote,
  CommunityVoteDocument,
} from '../schemas';
import type { CommunityActor } from './community-actor.service';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export type CommunityRateKind = 'post' | 'answer' | 'comment' | 'vote' | 'report' | 'follow';

@Injectable()
export class CheckCommunityRateService {
  constructor(
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityAnswer.name) private readonly answerModel: Model<CommunityAnswerDocument>,
    @InjectModel(CommunityComment.name) private readonly commentModel: Model<CommunityCommentDocument>,
    @InjectModel(CommunityVote.name) private readonly voteModel: Model<CommunityVoteDocument>,
    @InjectModel(CommunityReport.name) private readonly reportModel: Model<CommunityReportDocument>,
    @InjectModel(CommunityMemberFollow.name) private readonly followModel: Model<CommunityMemberFollowDocument>,
  ) {}

  async execute(actor: CommunityActor, kind: CommunityRateKind): Promise<void> {
    if (actor.access.staff) return;
    const now = Date.now();
    const since = (ms: number) => ({ $gte: new Date(now - ms) });
    const author = actor.member._id;

    let over = false;
    if (kind === 'post') {
      const [hour, day] = await Promise.all([
        this.postModel.countDocuments({ author, createdAt: since(HOUR) }),
        this.postModel.countDocuments({ author, createdAt: since(DAY) }),
      ]);
      over = hour >= COMMUNITY_RATE.postsPerHour || day >= COMMUNITY_RATE.postsPerDay;
    } else if (kind === 'answer') {
      over = (await this.answerModel.countDocuments({ author, createdAt: since(HOUR) })) >= COMMUNITY_RATE.answersPerHour;
    } else if (kind === 'comment') {
      over = (await this.commentModel.countDocuments({ author, createdAt: since(HOUR) })) >= COMMUNITY_RATE.commentsPerHour;
    } else if (kind === 'vote') {
      over = (await this.voteModel.countDocuments({ member: author, createdAt: since(HOUR) })) >= COMMUNITY_RATE.votesPerHour;
    } else if (kind === 'follow') {
      over = (await this.followModel.countDocuments({ follower: author, createdAt: since(HOUR) })) >= COMMUNITY_RATE.followsPerHour;
    } else {
      over = (await this.reportModel.countDocuments({ reporter: author, createdAt: since(DAY) })) >= COMMUNITY_RATE.reportsPerDay;
    }

    if (over) {
      throw new HttpException(
        { code: 'COMMUNITY_RATE_LIMITED', message: 'وصلت إلى الحدّ المسموح من المشاركات خلال وقت قصير. يُرجى المحاولة لاحقًا.' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
