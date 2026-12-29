import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { CommunityMember, CommunityMemberDocument, CommunityMemberFollow, CommunityMemberFollowDocument } from '../schemas';
import { CommunityActorService } from './community-actor.service';
import { PresentCommunityMembersService, type PublicCommunityMember } from './present-community-members.service';

const PAGE = 24;

@Injectable()
export class FindCommunityFollowsService {
  constructor(
    @InjectModel(CommunityMemberFollow.name) private readonly followModel: Model<CommunityMemberFollowDocument>,
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    private readonly actorService: CommunityActorService,
    private readonly presentMembers: PresentCommunityMembersService,
  ) {}

  async execute(userId: string, memberId: string, kind: 'followers' | 'following', page = 1): Promise<{ items: Array<{ member: PublicCommunityMember; following: boolean; mine: boolean }>; hasMore: boolean }> {
    const actor = await this.actorService.execute(userId, 'read');
    if (!isValidObjectId(memberId) || !(await this.memberModel.exists({ _id: new Types.ObjectId(memberId) }))) throw new NotFoundException('العضو غير موجود');
    const id = new Types.ObjectId(memberId);
    const filter = kind === 'followers' ? { following: id } : { follower: id };
    const rows = await this.followModel
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((Math.max(1, page) - 1) * PAGE)
      .limit(PAGE + 1)
      .lean();
    const ids = rows.slice(0, PAGE).map((row) => (kind === 'followers' ? row.follower : row.following));
    const [members, mine] = await Promise.all([
      this.presentMembers.execute(ids),
      this.followModel.find({ follower: actor.member._id, following: { $in: ids } }).distinct('following'),
    ]);
    const followed = new Set(mine.map(String));
    return {
      hasMore: rows.length > PAGE,
      items: ids
        .map((item) => members.get(String(item)))
        .filter((member): member is PublicCommunityMember => Boolean(member))
        .map((member) => ({ member, following: followed.has(member._id), mine: member._id === actor.memberId })),
    };
  }
}
