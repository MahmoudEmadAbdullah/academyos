import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { CommunityAnswer, CommunityAnswerDocument, CommunityMember, CommunityMemberDocument, CommunityPost, CommunityPostDocument } from '../schemas';
import { CommunityActorService } from './community-actor.service';
import { RecomputeCommunityCountsService } from './recompute-community-counts.service';

@Injectable()
export class AcceptCommunityAnswerService {
  constructor(
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityAnswer.name) private readonly answerModel: Model<CommunityAnswerDocument>,
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    private readonly actorService: CommunityActorService,
    private readonly recompute: RecomputeCommunityCountsService,
    private readonly notify: NotifyService,
  ) {}

  async execute(userId: string, input: { post: string; answer: string | null }): Promise<string | null> {
    const actor = await this.actorService.execute(userId, 'write');
    const post = isValidObjectId(input.post) ? await this.postModel.findById(new Types.ObjectId(input.post)) : null;
    if (!post || post.status !== 'published') throw new NotFoundException('المحتوى غير موجود');
    if (String(post.author) !== actor.memberId) throw new ForbiddenException('صاحب السؤال فقط يختار الإجابة المقبولة');
    if (post.kind !== 'question') throw new BadRequestException('قبول الإجابة متاح للأسئلة فقط');

    const previous = post.acceptedAnswer;
    if (!input.answer) {
      await this.postModel.updateOne({ _id: post._id }, { $set: { acceptedAnswer: null } });
      if (previous) await this.refreshAuthor(previous);
      return null;
    }

    const answer = isValidObjectId(input.answer) ? await this.answerModel.findOne({ _id: new Types.ObjectId(input.answer), post: post._id, status: 'published' }) : null;
    if (!answer) throw new NotFoundException('المحتوى غير موجود');
    if (String(answer.author) === actor.memberId) throw new BadRequestException('لا يمكنك قبول إجابتك على سؤالك');

    await this.postModel.updateOne({ _id: post._id }, { $set: { acceptedAnswer: answer._id } });
    await this.recompute.member(answer.author);
    if (previous && !previous.equals(answer._id)) await this.refreshAuthor(previous);

    const member = await this.memberModel.findById(answer.author).select('user').lean();
    if (member) this.notify.communityAccepted({ _id: post._id, title: post.title }, answer._id, member.user);
    return String(answer._id);
  }

  private async refreshAuthor(answerId: Types.ObjectId) {
    const answer = await this.answerModel.findById(answerId).select('author').lean();
    if (answer) await this.recompute.member(answer.author);
  }
}
