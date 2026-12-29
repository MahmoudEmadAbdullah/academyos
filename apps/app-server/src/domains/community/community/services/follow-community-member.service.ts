import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { CommunityMember, CommunityMemberDocument, CommunityMemberFollow, CommunityMemberFollowDocument } from '../schemas';
import { CheckCommunityRateService } from './check-community-rate.service';
import { CommunityActorService } from './community-actor.service';
import { PresentCommunityMembersService } from './present-community-members.service';
import { RecomputeCommunityCountsService } from './recompute-community-counts.service';

@Injectable()
export class FollowCommunityMemberService {
  constructor(
    @InjectModel(CommunityMemberFollow.name) private readonly followModel: Model<CommunityMemberFollowDocument>,
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    private readonly actorService: CommunityActorService,
    private readonly rate: CheckCommunityRateService,
    private readonly recompute: RecomputeCommunityCountsService,
    private readonly presentMembers: PresentCommunityMembersService,
    private readonly notify: NotifyService,
  ) {}

  async execute(userId: string, memberId: string, follow: boolean) {
    const actor = await this.actorService.execute(userId, 'read');
    if (follow) this.actorService.assertSubscription(actor, false);
    const target = isValidObjectId(memberId) ? await this.memberModel.findById(new Types.ObjectId(memberId)).select('user') : null;
    if (!target) throw new NotFoundException('العضو غير موجود');
    if (String(target._id) === actor.memberId) throw new BadRequestException('لا يمكنك متابعة نفسك');

    const filter = { follower: actor.member._id, following: target._id };
    if (follow) {
      await this.rate.execute(actor, 'follow');
      const result = await this.followModel.updateOne(filter, { $setOnInsert: filter }, { upsert: true }).catch((error: { code?: number }) => {
        if (error.code === 11000) return { upsertedCount: 0 };
        throw error;
      });
      if (result.upsertedCount) {
        const me = await this.presentMembers.execute([actor.member._id]);
        this.notify.communityFollowed(actor.member._id, me.get(actor.memberId)?.name ?? '', target._id, target.user);
      }
    } else {
      await this.followModel.deleteOne(filter);
    }

    const [mine, theirs] = await Promise.all([this.recompute.follows(actor.member._id), this.recompute.follows(target._id)]);
    return { following: follow, followers: theirs.followers, myFollowing: mine.following };
  }
}
