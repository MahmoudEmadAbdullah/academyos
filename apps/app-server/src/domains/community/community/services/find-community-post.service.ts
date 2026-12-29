import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { cairoDay } from 'src/shared/utils/cairo-day.util';
import type { CommunityPostView } from '../community.views';
import {
  CommunityFollow,
  CommunityFollowDocument,
  CommunityPost,
  CommunityPostDocument,
  CommunityView,
  CommunityViewDocument,
  CommunityVote,
  CommunityVoteDocument,
} from '../schemas';
import { visibleTo } from '../utils/community.util';
import { BuildCommunityCardsService } from './build-community-cards.service';
import { CommunityActorService } from './community-actor.service';
import { FindCommunityAnswersService } from './find-community-answers.service';

@Injectable()
export class FindCommunityPostService {
  constructor(
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityVote.name) private readonly voteModel: Model<CommunityVoteDocument>,
    @InjectModel(CommunityFollow.name) private readonly followModel: Model<CommunityFollowDocument>,
    @InjectModel(CommunityView.name) private readonly viewModel: Model<CommunityViewDocument>,
    private readonly actorService: CommunityActorService,
    private readonly buildCards: BuildCommunityCardsService,
    private readonly findAnswers: FindCommunityAnswersService,
  ) {}

  async execute(userId: string, postId: string): Promise<CommunityPostView> {
    const actor = await this.actorService.execute(userId, 'read');
    const post = isValidObjectId(postId) ? await this.postModel.findById(new Types.ObjectId(postId)).lean() : null;
    if (!post || !visibleTo(post, actor.memberId)) throw new NotFoundException('المحتوى غير موجود');

    const mine = String(post.author) === actor.memberId;
    if (post.status === 'published' && !mine) await this.view(actor.member._id, post._id);

    const [[card], vote, following, answers, fresh] = await Promise.all([
      this.buildCards.execute([post], actor.memberId),
      this.voteModel.findOne({ member: actor.member._id, targetType: 'post', target: post._id }).select('value').lean(),
      this.followModel.exists({ member: actor.member._id, post: post._id }),
      this.findAnswers.page(post, actor.memberId),
      this.postModel.findById(post._id).select('counts').lean(),
    ]);
    const counts = fresh?.counts ?? post.counts;

    return {
      ...card,
      body: post.body,
      editedAt: post.editedAt ?? null,
      mine,
      myVote: vote?.value ?? 0,
      following: Boolean(following),
      counts: {
        answers: counts?.answers ?? 0,
        score: counts?.score ?? 0,
        views: counts?.views ?? 0,
        up: counts?.up ?? 0,
        down: counts?.down ?? 0,
        followers: counts?.followers ?? 0,
      },
      acceptedAnswer: post.acceptedAnswer ? String(post.acceptedAnswer) : null,
      answers,
    };
  }

  private async view(member: Types.ObjectId, post: Types.ObjectId) {
    try {
      await this.viewModel.create({ member, post, day: cairoDay(new Date()) });
      await this.postModel.updateOne({ _id: post }, { $inc: { 'counts.views': 1 } });
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
    }
  }
}
