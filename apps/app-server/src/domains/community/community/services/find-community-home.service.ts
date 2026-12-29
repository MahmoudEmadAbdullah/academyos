import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Platform, PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { COMMUNITY_DOWNVOTE_MIN_CONTRIBUTIONS, type CommunityAccessLevel } from 'src/shared/constants';
import type { CommunityCategoryView, CommunityPostCardView, CommunityTagView } from '../community.views';
import { CommunityCategory, CommunityCategoryDocument, CommunityMember, CommunityMemberDocument, CommunityPost, CommunityPostDocument, CommunityTag, CommunityTagDocument } from '../schemas';
import { isBanned } from '../utils/community.util';
import { BuildCommunityCardsService } from './build-community-cards.service';
import { CommunityActorService } from './community-actor.service';
import { PresentCommunityMembersService, type PublicCommunityMember } from './present-community-members.service';

export interface CommunityHomeView {
  access: CommunityAccessLevel;
  staff: boolean;
  subscriptionActive: boolean;
  me: {
    member: PublicCommunityMember | null;
    displayName: string | null;
    showcasePlatform: string | null;
    platforms: Array<{ _id: string; name: string; subdomain: string }>;
    canDownvote: boolean;
    bannedUntil: Date | null;
    bannedPermanently: boolean;
  };
  categories: CommunityCategoryView[];
  tags: CommunityTagView[];
  pinned: CommunityPostCardView[];
  stats: { posts: number; solved: number; members: number };
}

@Injectable()
export class FindCommunityHomeService {
  constructor(
    @InjectModel(CommunityCategory.name) private readonly categoryModel: Model<CommunityCategoryDocument>,
    @InjectModel(CommunityTag.name) private readonly tagModel: Model<CommunityTagDocument>,
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
    private readonly actorService: CommunityActorService,
    private readonly buildCards: BuildCommunityCardsService,
    private readonly presentMembers: PresentCommunityMembersService,
  ) {}

  async execute(userId: string): Promise<CommunityHomeView> {
    const actor = await this.actorService.execute(userId, 'read');
    const categories = await this.categoryModel.find({ hidden: false }).sort({ order: 1, createdAt: 1 }).lean();
    const visible = categories.map((row) => row._id);

    const [counts, tags, pinnedRows, posts, solved, members, me, platforms] = await Promise.all([
      this.postModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { status: 'published', category: { $in: visible } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
      this.tagModel.find({ hidden: false }).sort({ order: 1, key: 1 }).lean(),
      this.postModel.find({ status: 'published', pinned: true, category: { $in: visible } }).sort({ lastActivityAt: -1 }).limit(5).lean(),
      this.postModel.countDocuments({ status: 'published', category: { $in: visible } }),
      this.postModel.countDocuments({ status: 'published', category: { $in: visible }, acceptedAnswer: { $ne: null } }),
      this.memberModel.estimatedDocumentCount(),
      this.presentMembers.execute([actor.member._id]),
      this.platformModel.find({ owner: new Types.ObjectId(userId), deleted: false }).select('name subdomain').sort({ createdAt: 1 }).lean(),
    ]);
    const countOf = new Map(counts.map((row) => [String(row._id), row.count]));
    const contributions = (actor.member.stats?.posts ?? 0) + (actor.member.stats?.answers ?? 0);
    const banned = isBanned(actor.member.ban, new Date());

    return {
      access: actor.access.level,
      staff: actor.access.staff,
      subscriptionActive: actor.access.subscriptionActive,
      me: {
        member: me.get(actor.memberId) ?? null,
        displayName: actor.member.displayName ?? null,
        showcasePlatform: actor.member.showcasePlatform ? String(actor.member.showcasePlatform) : null,
        platforms: platforms.map((row) => ({ _id: String(row._id), name: row.name, subdomain: row.subdomain })),
        canDownvote: actor.access.staff || contributions >= COMMUNITY_DOWNVOTE_MIN_CONTRIBUTIONS,
        bannedUntil: banned && !actor.member.ban?.permanent ? (actor.member.ban?.until ?? null) : null,
        bannedPermanently: banned && Boolean(actor.member.ban?.permanent),
      },
      categories: categories.map((row) => ({
        _id: String(row._id),
        key: row.key,
        name: { ar: row.name.ar, en: row.name.en },
        description: { ar: row.description.ar, en: row.description.en },
        kind: row.kind,
        staffOnly: row.staffOnly,
        openToInactive: Boolean(row.openToInactive),
        posts: countOf.get(String(row._id)) ?? 0,
      })),
      tags: tags.map((row) => ({ key: row.key, name: { ar: row.name.ar, en: row.name.en } })),
      pinned: await this.buildCards.execute(pinnedRows, actor.memberId),
      stats: { posts, solved, members },
    };
  }
}
