import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import {
  CommunityAnswer,
  CommunityAnswerDocument,
  CommunityCategory,
  CommunityCategoryDocument,
  CommunityMember,
  CommunityMemberDocument,
  CommunityMemberFollow,
  CommunityMemberFollowDocument,
  CommunityPost,
  CommunityPostDocument,
} from '../schemas';
import { CommunityActorService } from './community-actor.service';
import { PresentCommunityMembersService, type PublicCommunityMember } from './present-community-members.service';
import { CommunityLinkKind, CommunityReasonCode } from '@academyos/constants';

export interface CommunityProfileView {
  member: PublicCommunityMember;
  bio: string | null;
  links: Array<{ kind: CommunityLinkKind; url: string }>;
  joinedAt: Date | null;
  mine: boolean;
  following: boolean;
  followsMe: boolean;
  reputation: number;
  topCategories: Array<{ key: string; name: { ar: string; en: string }; posts: number }>;
  pending: { state: 'pending' | 'review' | 'rejected'; reasonCode: CommunityReasonCode | null; headline: string | null; bio: string | null; links: Array<{ kind: CommunityLinkKind; url: string }> } | null;
}

@Injectable()
export class FindCommunityProfileService {
  constructor(
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    @InjectModel(CommunityMemberFollow.name) private readonly followModel: Model<CommunityMemberFollowDocument>,
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityAnswer.name) private readonly answerModel: Model<CommunityAnswerDocument>,
    @InjectModel(CommunityCategory.name) private readonly categoryModel: Model<CommunityCategoryDocument>,
    private readonly actorService: CommunityActorService,
    private readonly presentMembers: PresentCommunityMembersService,
  ) {}

  async execute(userId: string, memberId: string): Promise<CommunityProfileView> {
    const actor = await this.actorService.execute(userId, 'read');
    const row = isValidObjectId(memberId) ? await this.memberModel.findById(new Types.ObjectId(memberId)).lean() : null;
    if (!row) throw new NotFoundException('العضو غير موجود');
    const mine = String(row._id) === actor.memberId;

    const [members, following, followsMe, postScore, answerScore, byCategory] = await Promise.all([
      this.presentMembers.execute([row._id]),
      mine ? null : this.followModel.exists({ follower: actor.member._id, following: row._id }),
      mine ? null : this.followModel.exists({ follower: row._id, following: actor.member._id }),
      this.postModel.aggregate<{ total: number }>([{ $match: { author: row._id, status: 'published' } }, { $group: { _id: null, total: { $sum: '$counts.score' } } }]),
      this.answerModel.aggregate<{ total: number }>([{ $match: { author: row._id, status: 'published' } }, { $group: { _id: null, total: { $sum: '$counts.score' } } }]),
      this.postModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { author: row._id, status: 'published' } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 3 },
      ]),
    ]);
    const categories = await this.categoryModel.find({ _id: { $in: byCategory.map((item) => item._id) }, hidden: false }).select('key name').lean();
    const categoryOf = new Map(categories.map((item) => [String(item._id), item]));
    const review = mine ? row.profileReview : null;

    return {
      member: members.get(String(row._id))!,
      bio: row.bio ?? null,
      links: (row.links ?? []).map((link) => ({ kind: link.kind, url: link.url })),
      joinedAt: row.createdAt ?? null,
      mine,
      following: Boolean(following),
      followsMe: Boolean(followsMe),
      reputation: (postScore[0]?.total ?? 0) + (answerScore[0]?.total ?? 0),
      topCategories: byCategory
        .filter((item) => categoryOf.has(String(item._id)))
        .map((item) => {
          const category = categoryOf.get(String(item._id))!;
          return { key: category.key, name: { ar: category.name.ar, en: category.name.en }, posts: item.count };
        }),
      pending: review
        ? {
            state: review.state,
            reasonCode: review.state === 'rejected' ? (review.moderation?.reasonCode ?? null) : null,
            headline: review.headline ?? null,
            bio: review.bio ?? null,
            links: (review.links ?? []).map((link) => ({ kind: link.kind, url: link.url })),
          }
        : null,
    };
  }
}
