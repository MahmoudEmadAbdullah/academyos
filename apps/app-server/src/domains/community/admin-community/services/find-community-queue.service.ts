import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import {
  CommunityMember,
  CommunityMemberDocument,
  CommunityModerationLog,
  CommunityModerationLogDocument,
  CommunityReport,
  CommunityReportDocument,
} from 'src/domains/community/community/schemas';
import { CommunityTargetsService } from 'src/domains/community/community/services';
import { PresentCommunityAuthorsService, type AdminCommunityAuthor } from './present-community-authors.service';
import {
  COMMUNITY_QUEUE_BUCKETS,
  COMMUNITY_TARGET_TYPES,
  CommunityReportReason,
  CommunityStatus,
  CommunityTargetType,
} from '@academyos/constants';

export type CommunityQueueBucket = (typeof COMMUNITY_QUEUE_BUCKETS)[number];

export type CommunityQueueReason = 'reported' | 'auto_hidden' | 'appeal' | 'revision' | 'ai_unsure' | 'stuck' | 'profile';

export interface CommunityQueueItem {
  type: CommunityTargetType | 'profile';
  _id: string;
  post: { _id: string; title: string } | null;
  title: string | null;
  body: string;
  revision: { title: string | null; body: string; state: string } | null;
  status: CommunityStatus;
  reason: CommunityQueueReason;
  author: AdminCommunityAuthor | null;
  moderation: { by: string | null; verdict: string | null; reasonCode: string | null; score: number | null; note: string | null; at: Date | null };
  reports: { open: number; reasons: Array<{ reason: CommunityReportReason; count: number }>; notes: string[] };
  createdAt: Date;
}

const STUCK_MS = 60 * 60 * 1000;
const PER_TYPE = 200;
const PRIORITY: Record<CommunityQueueReason, number> = { reported: 0, auto_hidden: 1, appeal: 2, revision: 3, profile: 4, ai_unsure: 5, stuck: 6 };

@Injectable()
export class FindCommunityQueueService {
  constructor(
    private readonly targets: CommunityTargetsService,
    private readonly presentAuthors: PresentCommunityAuthorsService,
    @InjectModel(CommunityReport.name) private readonly reportModel: Model<CommunityReportDocument>,
    @InjectModel(CommunityModerationLog.name) private readonly logModel: Model<CommunityModerationLogDocument>,
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
  ) {}

  private profiles(bucket: CommunityQueueBucket) {
    if (bucket === 'reported') return null;
    if (bucket === 'stuck') return { 'profileReview.state': 'pending', 'profileReview.at': { $lt: new Date(Date.now() - STUCK_MS) } };
    return bucket === 'review' ? { 'profileReview.state': 'review' } : { $or: [{ 'profileReview.state': 'review' }, { 'profileReview.state': 'pending', 'profileReview.at': { $lt: new Date(Date.now() - STUCK_MS) } }] };
  }

  private filters(bucket: CommunityQueueBucket, type: CommunityTargetType): FilterQuery<unknown> {
    const reported = { status: { $in: ['published', 'review'] }, openReports: { $gt: 0 } };
    const review = type === 'comment' ? { status: 'review' } : { $or: [{ status: 'review' }, { 'revision.state': 'review' }] };
    const stuck = { status: 'pending', createdAt: { $lt: new Date(Date.now() - STUCK_MS) } };
    if (bucket === 'reported') return reported;
    if (bucket === 'review') return review;
    if (bucket === 'stuck') return stuck;
    return { $or: [reported, review, stuck] };
  }

  async execute(input: { bucket?: CommunityQueueBucket | null; type?: CommunityTargetType | null; page?: number | null }) {
    const bucket = input.bucket ?? 'all';
    const types = input.type ? [input.type] : [...COMMUNITY_TARGET_TYPES];
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = 20;

    const rows = (
      await Promise.all(
        types.map(async (type) =>
          ((await this.targets.model(type).find(this.filters(bucket, type)).sort({ createdAt: 1 }).limit(PER_TYPE).lean()) as unknown as Array<Record<string, any>>).map((row) => ({
            type,
            row,
          })),
        ),
      )
    ).flat();

    const profileFilter = !input.type ? this.profiles(bucket) : null;
    const profileRows = profileFilter ? await this.memberModel.find(profileFilter).sort({ 'profileReview.at': 1 }).limit(PER_TYPE).lean() : [];

    const ids = rows.map(({ row }) => row._id as Types.ObjectId);
    const [hidden, reports] = await Promise.all([
      this.logModel.find({ target: { $in: ids }, action: 'auto_hide' }).distinct('target'),
      this.reportModel.find({ target: { $in: ids }, status: 'open' }).select('target reason note').lean(),
    ]);
    const autoHidden = new Set(hidden.map(String));

    const reasonOf = (type: CommunityTargetType, row: Record<string, any>): CommunityQueueReason => {
      if (row.status === 'published' && row.openReports > 0) return 'reported';
      if (row.status === 'review' && autoHidden.has(String(row._id))) return 'auto_hidden';
      if ((row.status === 'review' || row.revision?.state === 'review') && row.appealedAt) return 'appeal';
      if (type !== 'comment' && row.revision?.state === 'review') return 'revision';
      if (row.status === 'review') return 'ai_unsure';
      return 'stuck';
    };

    const profileItems = profileRows.map((member) => ({
      type: 'profile' as const,
      reason: 'profile' as CommunityQueueReason,
      row: {
        _id: member._id,
        author: member._id,
        title: member.profileReview?.headline ?? null,
        body: [member.profileReview?.bio, ...(member.profileReview?.links ?? []).map((link) => `${link.kind}: ${link.url}`)].filter(Boolean).join('\n'),
        status: member.profileReview?.state === 'review' ? 'review' : 'pending',
        moderation: member.profileReview?.moderation,
        createdAt: member.profileReview?.at ?? member.updatedAt,
        openReports: 0,
        revision: null,
      } as Record<string, any>,
    }));
    const sorted = [
      ...rows.map((item) => ({ ...item, reason: reasonOf(item.type, item.row) })),
      ...profileItems,
    ]
      .sort((a, b) => PRIORITY[a.reason] - PRIORITY[b.reason] || (b.row.openReports ?? 0) - (a.row.openReports ?? 0) || +new Date(a.row.createdAt) - +new Date(b.row.createdAt));
    const slice = sorted.slice((page - 1) * limit, page * limit);

    const postIds = slice.filter(({ type }) => type !== 'profile').map(({ type, row }) => (type === 'post' ? row._id : row.post));
    const [posts, authors] = await Promise.all([
      this.targets.posts.find({ _id: { $in: postIds } }).select('title').lean(),
      this.presentAuthors.execute(slice.map(({ row }) => row.author)),
    ]);
    const titleOf = new Map(posts.map((post) => [String(post._id), post.title]));

    const items: CommunityQueueItem[] = slice.map(({ type, row, reason }) => {
      const postId = type === 'profile' ? '' : String(type === 'post' ? row._id : row.post);
      const own = reports.filter((report) => String(report.target) === String(row._id));
      const reasons = new Map<CommunityReportReason, number>();
      for (const report of own) reasons.set(report.reason, (reasons.get(report.reason) ?? 0) + 1);
      const moderation = reason === 'revision' || (reason === 'appeal' && row.revision?.state === 'review') ? row.revision?.moderation : row.moderation;
      return {
        type,
        _id: String(row._id),
        post: titleOf.has(postId) ? { _id: postId, title: titleOf.get(postId)! } : null,
        title: type === 'post' || type === 'profile' ? row.title : null,
        body: row.body,
        revision: row.revision ? { title: row.revision.title ?? null, body: row.revision.body, state: row.revision.state } : null,
        status: row.status,
        reason,
        author: authors.get(String(row.author)) ?? null,
        moderation: {
          by: moderation?.by ?? null,
          verdict: moderation?.verdict ?? null,
          reasonCode: moderation?.reasonCode ?? null,
          score: moderation?.score ?? null,
          note: moderation?.note ?? null,
          at: moderation?.at ?? null,
        },
        reports: {
          open: own.length,
          reasons: [...reasons].map(([key, count]) => ({ reason: key, count })).sort((a, b) => b.count - a.count),
          notes: own.map((report) => report.note).filter((note): note is string => Boolean(note)).slice(0, 3),
        },
        createdAt: row.createdAt,
      };
    });

    const counts = Object.fromEntries(
      await Promise.all(
        (['all', 'reported', 'review', 'stuck'] as const).map(async (key) => [
          key,
          (await Promise.all(COMMUNITY_TARGET_TYPES.map((type) => this.targets.model(type).countDocuments(this.filters(key, type))))).reduce((sum, value) => sum + value, 0) +
            (this.profiles(key) ? await this.memberModel.countDocuments(this.profiles(key)!) : 0),
        ]),
      ),
    ) as Record<CommunityQueueBucket, number>;

    return {
      items,
      counts,
      pagination: { page, limit, totalItems: sorted.length, totalPages: Math.max(1, Math.ceil(sorted.length / limit)), hasNext: page * limit < sorted.length, hasPrev: page > 1 },
    };
  }
}
