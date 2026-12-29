import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import {
  CommunityAnswer,
  CommunityAnswerDocument,
  CommunityCategory,
  CommunityCategoryDocument,
  CommunityMember,
  CommunityMemberDocument,
  CommunityModerationLog,
  CommunityModerationLogDocument,
  CommunityPost,
  CommunityPostDocument,
} from 'src/domains/community/community/schemas';
import { loadInternalScope } from 'src/shared/utils/internal-scope.util';

const DAY = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 30;

@Injectable()
export class GetCommunityOverviewService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityAnswer.name) private readonly answerModel: Model<CommunityAnswerDocument>,
    @InjectModel(CommunityCategory.name) private readonly categoryModel: Model<CommunityCategoryDocument>,
    @InjectModel(CommunityModerationLog.name) private readonly logModel: Model<CommunityModerationLogDocument>,
  ) {}

  async execute(input: { includeInternal?: boolean | null }) {
    const since = new Date(Date.now() - WINDOW_DAYS * DAY);
    const scope = await loadInternalScope(this.connection);
    const internalMembers = scope.users.length ? await this.memberModel.find({ user: { $in: scope.users } }).distinct('_id') : [];
    const exclude = input.includeInternal ? [] : internalMembers;
    const author = exclude.length ? { author: { $nin: exclude } } : {};

    const [members, posts, answers, questions, postAuthors, answerAuthors, byCategory, aiLogs, adminLogs] = await Promise.all([
      this.memberModel.countDocuments(exclude.length ? { _id: { $nin: exclude } } : {}),
      this.postModel.countDocuments({ ...author, status: 'published', publishedAt: { $gte: since } }),
      this.answerModel.countDocuments({ ...author, status: 'published', publishedAt: { $gte: since } }),
      this.postModel.find({ ...author, status: 'published', kind: 'question', publishedAt: { $gte: since } }).select('publishedAt acceptedAnswer').lean(),
      this.postModel.distinct('author', { ...author, createdAt: { $gte: since } }),
      this.answerModel.distinct('author', { ...author, createdAt: { $gte: since } }),
      this.postModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { ...author, status: 'published', publishedAt: { $gte: since } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      this.logModel.find({ by: 'ai', createdAt: { $gte: since } }).select('target action').lean(),
      this.logModel.find({ by: 'admin', createdAt: { $gte: since }, action: { $in: ['approve', 'reject', 'hide', 'restore'] } }).select('target action').lean(),
    ]);

    const firsts = questions.length
      ? await this.answerModel.aggregate<{ _id: Types.ObjectId; first: Date }>([
          { $match: { post: { $in: questions.map((row) => row._id) }, status: 'published', ...author } },
          { $group: { _id: '$post', first: { $min: '$publishedAt' } } },
        ])
      : [];
    const firstOf = new Map(firsts.map((row) => [String(row._id), row.first]));
    const waits = questions
      .map((row) => {
        const first = firstOf.get(String(row._id));
        return first && row.publishedAt ? first.getTime() - row.publishedAt.getTime() : null;
      })
      .filter((value): value is number => value !== null);
    const within24h = waits.filter((value) => value <= DAY).length;
    const median = waits.length ? [...waits].sort((a, b) => a - b)[Math.floor(waits.length / 2)] : null;

    const aiVerdict = new Map(aiLogs.map((row) => [String(row.target), row.action]));
    const overturned = adminLogs.filter((row) => {
      const ai = aiVerdict.get(String(row.target));
      return (ai === 'reject' && (row.action === 'approve' || row.action === 'restore')) || (ai === 'approve' && (row.action === 'reject' || row.action === 'hide'));
    }).length;
    const aiDecided = aiLogs.filter((row) => row.action === 'approve' || row.action === 'reject').length;

    const categories = await this.categoryModel.find({ _id: { $in: byCategory.map((row) => row._id) } }).select('key name').lean();
    const categoryOf = new Map(categories.map((row) => [String(row._id), row]));

    return {
      windowDays: WINDOW_DAYS,
      members,
      activeMembers: new Set([...postAuthors, ...answerAuthors].map(String)).size,
      posts,
      answers,
      questions: questions.length,
      solved: questions.filter((row) => row.acceptedAnswer).length,
      answeredWithin24h: within24h,
      medianFirstAnswerHours: median === null ? null : Math.round((median / (60 * 60 * 1000)) * 10) / 10,
      ai: { decided: aiDecided, review: aiLogs.filter((row) => row.action === 'review').length, overturned },
      topCategories: byCategory.map((row) => ({ key: categoryOf.get(String(row._id))?.key ?? '', name: categoryOf.get(String(row._id))?.name ?? { ar: '', en: '' }, posts: row.count })),
      internalMembers: internalMembers.length,
    };
  }
}
