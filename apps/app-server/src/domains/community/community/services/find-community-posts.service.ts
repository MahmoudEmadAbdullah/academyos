import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, SortOrder } from 'mongoose';
import { SUPPORTED_LOCALES, type SupportedLocale } from 'src/shared/constants';
import type { CommunityPostCardView } from '../community.views';
import { isValidObjectId, Types } from 'mongoose';
import {
  CommunityCategory,
  CommunityCategoryDocument,
  CommunityMemberFollow,
  CommunityMemberFollowDocument,
  CommunityPost,
  CommunityPostDocument,
} from '../schemas';
import { communitySearchTerms } from '../utils/community.util';
import { BuildCommunityCardsService } from './build-community-cards.service';
import { CommunityActorService } from './community-actor.service';
import { COMMUNITY_LIMITS, COMMUNITY_SORTS, CommunitySort } from '@academyos/constants';

export interface FindCommunityPostsInput {
  category?: string | null;
  tag?: string | null;
  sort?: CommunitySort | null;
  search?: string | null;
  locale?: SupportedLocale | null;
  author?: string | null;
  following?: boolean | null;
  page?: number | null;
  limit?: number | null;
}

const SORTS: Record<CommunitySort, Record<string, SortOrder>> = {
  active: { pinned: -1, lastActivityAt: -1 },
  newest: { publishedAt: -1 },
  top: { 'counts.score': -1, publishedAt: -1 },
  unanswered: { publishedAt: -1 },
};

@Injectable()
export class FindCommunityPostsService {
  constructor(
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityCategory.name) private readonly categoryModel: Model<CommunityCategoryDocument>,
    @InjectModel(CommunityMemberFollow.name) private readonly followModel: Model<CommunityMemberFollowDocument>,
    private readonly actorService: CommunityActorService,
    private readonly buildCards: BuildCommunityCardsService,
  ) {}

  async execute(userId: string, input: FindCommunityPostsInput) {
    const actor = await this.actorService.execute(userId, 'read');
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = Math.min(COMMUNITY_LIMITS.pageMax, Math.max(1, Math.floor(input.limit ?? COMMUNITY_LIMITS.pageSize)));
    const sort: CommunitySort = input.sort && (COMMUNITY_SORTS as readonly string[]).includes(input.sort) ? input.sort : 'active';

    const filter: FilterQuery<CommunityPostDocument> = { status: 'published' };
    const hidden = await this.categoryModel.find({ hidden: true }).distinct('_id');
    if (input.category) {
      const category = await this.categoryModel.findOne({ key: input.category, hidden: false }).select('_id').lean();
      if (!category) return { items: [], total: 0, page, hasMore: false };
      filter.category = category._id;
    } else if (hidden.length) {
      filter.category = { $nin: hidden };
    }
    if (input.tag) filter.tags = String(input.tag);
    if (input.author) filter.author = isValidObjectId(input.author) ? new Types.ObjectId(input.author) : new Types.ObjectId();
    else if (input.following) {
      const ids = await this.followModel.find({ follower: actor.member._id }).distinct('following');
      if (!ids.length) return { items: [], total: 0, page, hasMore: false };
      filter.author = { $in: ids };
    }
    if (input.locale && (SUPPORTED_LOCALES as readonly string[]).includes(input.locale)) filter.locale = input.locale;
    if (sort === 'unanswered') Object.assign(filter, { kind: 'question', 'counts.answers': 0 });

    const terms = communitySearchTerms(input.search);
    if (terms) filter.$text = { $search: terms };

    const query = this.postModel.find(filter);
    if (terms) query.select({ score: { $meta: 'textScore' } }).sort({ score: { $meta: 'textScore' } });
    else query.sort(SORTS[sort]);

    const [rows, total] = await Promise.all([query.skip((page - 1) * limit).limit(limit).lean(), this.postModel.countDocuments(filter)]);
    const items: CommunityPostCardView[] = await this.buildCards.execute(rows, actor.memberId);
    return { items, total, page, hasMore: page * limit < total };
  }
}
