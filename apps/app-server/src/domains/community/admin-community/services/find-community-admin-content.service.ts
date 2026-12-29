import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, isValidObjectId, Model, Types } from 'mongoose';
import { CommunityCategory, CommunityCategoryDocument } from 'src/domains/community/community/schemas';
import { CommunityTargetsService } from 'src/domains/community/community/services';
import { communityExcerpt, communitySearchTerms } from 'src/domains/community/community/utils/community.util';
import { PresentCommunityAuthorsService } from './present-community-authors.service';
import { COMMUNITY_STATUSES, CommunityStatus, CommunityTargetType } from '@academyos/constants';

export interface FindCommunityAdminContentInput {
  type: CommunityTargetType;
  status?: CommunityStatus | null;
  category?: string | null;
  search?: string | null;
  member?: string | null;
  page?: number | null;
}

@Injectable()
export class FindCommunityAdminContentService {
  constructor(
    private readonly targets: CommunityTargetsService,
    private readonly presentAuthors: PresentCommunityAuthorsService,
    @InjectModel(CommunityCategory.name) private readonly categoryModel: Model<CommunityCategoryDocument>,
  ) {}

  async execute(input: FindCommunityAdminContentInput) {
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = 20;
    const model = this.targets.model(input.type);

    const filter: FilterQuery<Record<string, unknown>> = {};
    if (input.status) filter.status = input.status;
    if (input.member && isValidObjectId(input.member)) filter.author = new Types.ObjectId(input.member);
    if (input.type === 'post' && input.category) {
      const category = await this.categoryModel.findOne({ key: input.category }).select('_id').lean();
      filter.category = category?._id ?? new Types.ObjectId();
    }
    const terms = input.type === 'post' ? communitySearchTerms(input.search) : null;
    if (terms) filter.$text = { $search: terms };

    const [rows, totalItems, grouped] = await Promise.all([
      model.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      model.countDocuments(filter),
      model.aggregate<{ _id: CommunityStatus; count: number }>([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    const rowsAny = rows as unknown as Array<Record<string, any>>;
    const postIds = rowsAny.map((row) => (input.type === 'post' ? row._id : row.post));
    const [posts, authors] = await Promise.all([
      this.targets.posts.find({ _id: { $in: postIds } }).select('title').lean(),
      this.presentAuthors.execute(rowsAny.map((row) => row.author)),
    ]);
    const titleOf = new Map(posts.map((post) => [String(post._id), post.title]));

    const counts = Object.fromEntries(COMMUNITY_STATUSES.map((status) => [status, 0])) as Record<CommunityStatus, number>;
    for (const row of grouped) if (row._id in counts) counts[row._id] = row.count;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    return {
      counts: { all: Object.values(counts).reduce((sum, value) => sum + value, 0), ...counts },
      pagination: { page, limit, totalItems, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
      items: rowsAny.map((row) => {
        const postId = String(input.type === 'post' ? row._id : row.post);
        return {
          type: input.type,
          _id: String(row._id),
          post: titleOf.has(postId) ? { _id: postId, title: titleOf.get(postId)! } : null,
          title: input.type === 'post' ? (row.title as string) : null,
          excerpt: communityExcerpt(String(row.body ?? ''), 240),
          status: row.status as CommunityStatus,
          author: authors.get(String(row.author)) ?? null,
          pinned: Boolean(row.pinned),
          locked: Boolean(row.locked),
          official: Boolean(row.official),
          featureStatus: (row.featureStatus as string | null) ?? null,
          score: row.counts?.score ?? 0,
          answers: row.counts?.answers ?? 0,
          openReports: row.openReports ?? 0,
          moderation: { by: row.moderation?.by ?? null, verdict: row.moderation?.verdict ?? null, reasonCode: row.moderation?.reasonCode ?? null, score: row.moderation?.score ?? null },
          createdAt: row.createdAt as Date,
        };
      }),
    };
  }
}
