import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { COMMUNITY_STRIKE_REASONS, COMMUNITY_STRIKES } from 'src/shared/constants';
import {
  CommunityAnswerDocument,
  CommunityCommentDocument,
  CommunityFollow,
  CommunityFollowDocument,
  CommunityMember,
  CommunityMemberDocument,
  CommunityModerationLog,
  CommunityModerationLogDocument,
  CommunityPostDocument,
  CommunityReport,
  CommunityReportDocument,
  type CommunityLogAction,
} from '../schemas';
import { CommunityTargetsService, type CommunityTargetDocument } from './community-targets.service';
import { RecomputeCommunityCountsService } from './recompute-community-counts.service';
import { CommunityReasonCode, CommunityStatus, CommunityTargetType } from '@academyos/constants';

export type CommunityVerdictAction = 'approve' | 'reject' | 'review' | 'hide' | 'restore';

export interface CommunityVerdictInput {
  type: CommunityTargetType;
  id: string;
  action: CommunityVerdictAction;
  by: 'ai' | 'admin' | 'system';
  admin?: string | null;
  reasonCode?: CommunityReasonCode | null;
  note?: string | null;
  score?: number | null;
  revision?: boolean;
  logAs?: CommunityLogAction;
}

const FROM: Record<'ai' | 'admin' | 'system', Record<CommunityVerdictAction, CommunityStatus[]>> = {
  ai: { approve: ['pending'], reject: ['pending'], review: ['pending'], hide: [], restore: [] },
  system: { approve: ['pending'], reject: [], review: ['pending', 'published'], hide: [], restore: [] },
  admin: {
    approve: ['pending', 'review', 'rejected', 'hidden'],
    reject: ['pending', 'review', 'published', 'hidden'],
    review: [],
    hide: ['pending', 'review', 'published'],
    restore: ['hidden', 'rejected'],
  },
};

const TO: Record<CommunityVerdictAction, CommunityStatus> = {
  approve: 'published',
  restore: 'published',
  reject: 'rejected',
  review: 'review',
  hide: 'hidden',
};

@Injectable()
export class ApplyCommunityVerdictService {
  private readonly logger = new Logger(ApplyCommunityVerdictService.name);

  constructor(
    private readonly targets: CommunityTargetsService,
    private readonly recompute: RecomputeCommunityCountsService,
    private readonly notify: NotifyService,
    @InjectModel(CommunityModerationLog.name) private readonly logModel: Model<CommunityModerationLogDocument>,
    @InjectModel(CommunityReport.name) private readonly reportModel: Model<CommunityReportDocument>,
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    @InjectModel(CommunityFollow.name) private readonly followModel: Model<CommunityFollowDocument>,
  ) {}

  async execute(input: CommunityVerdictInput): Promise<CommunityTargetDocument | null> {
    return input.revision ? this.revision(input) : this.content(input);
  }

  private moderation(input: CommunityVerdictInput, attempts?: number) {
    return {
      by: input.by,
      verdict: input.action === 'approve' || input.action === 'restore' ? 'approve' : input.action === 'review' ? 'review' : 'reject',
      reasonCode: input.action === 'reject' ? (input.reasonCode ?? null) : null,
      score: input.score ?? null,
      note: input.note ?? null,
      at: new Date(),
      admin: input.admin ? new Types.ObjectId(input.admin) : null,
      attempts: attempts ?? 0,
      queuedAt: null,
    };
  }

  private async content(input: CommunityVerdictInput): Promise<CommunityTargetDocument | null> {
    const allowed = FROM[input.by][input.action];
    if (!allowed.length) return null;
    const model = this.targets.model(input.type);
    const before = await model.findById(new Types.ObjectId(input.id)).select('status publishedAt moderation.attempts').lean();
    if (!before || !allowed.includes(before.status)) return null;

    const to = TO[input.action];
    const set: Record<string, unknown> = { status: to, moderation: this.moderation(input, before.moderation?.attempts) };
    if (to === 'published' && !before.publishedAt) set.publishedAt = new Date();

    const filter: FilterQuery<CommunityTargetDocument> = { _id: before._id, status: before.status };
    const row = await model.findOneAndUpdate(filter, { $set: set }, { new: true });
    if (!row) return null;

    await this.after(input, row, { was: before.status, firstPublish: to === 'published' && !before.publishedAt });
    return row;
  }

  private async revision(input: CommunityVerdictInput): Promise<CommunityTargetDocument | null> {
    if (input.type === 'comment' || !['approve', 'reject', 'review'].includes(input.action)) return null;
    const model = this.targets.model(input.type);
    const states = input.by === 'admin' ? ['pending', 'review', 'rejected'] : ['pending'];
    const current = await model.findOne({ _id: new Types.ObjectId(input.id), 'revision.state': { $in: states } });
    if (!current) return null;
    const revision = (current as CommunityPostDocument | CommunityAnswerDocument).revision!;

    let update: Record<string, unknown>;
    if (input.action === 'approve') {
      const fields: Record<string, unknown> = { body: revision.body, editedAt: new Date(), revision: null };
      if (input.type === 'post') {
        if (revision.title) fields.title = revision.title;
        if (revision.tags) fields.tags = revision.tags;
      }
      update = { $set: fields };
    } else {
      update = {
        $set: {
          'revision.state': input.action === 'reject' ? 'rejected' : 'review',
          'revision.moderation': this.moderation(input, revision.moderation?.attempts),
        },
      };
    }

    const row = await model.findOneAndUpdate({ _id: current._id, 'revision.state': revision.state, 'revision.at': revision.at }, update, { new: true });
    if (!row) return null;

    const action = input.action === 'approve' ? 'revision_approve' : input.action === 'reject' ? 'revision_reject' : 'revision_review';
    await this.log(input, row, action);
    if (input.action === 'reject') await this.afterReject(input, row);
    return row;
  }

  private async after(input: CommunityVerdictInput, row: CommunityTargetDocument, change: { was: CommunityStatus; firstPublish: boolean }) {
    await this.log(input, row, input.logAs ?? input.action);

    if (input.by === 'admin') {
      const outcome = input.action === 'approve' || input.action === 'restore' ? 'dismissed' : 'actioned';
      await this.reportModel.updateMany(
        { targetType: input.type, target: row._id, status: 'open' },
        { $set: { status: outcome, handledBy: input.admin ? new Types.ObjectId(input.admin) : null, handledAt: new Date() } },
      );
      await this.targets.model(input.type).updateOne({ _id: row._id }, { $set: { openReports: 0 } });
    }

    const published = row.status === 'published';
    const left = change.was === 'published' && !published;

    if (input.type === 'answer') {
      const answer = row as CommunityAnswerDocument;
      if (left) await this.targets.posts.updateOne({ _id: answer.post, acceptedAnswer: answer._id }, { $set: { acceptedAnswer: null } });
      await this.recompute.post(answer.post);
      if (change.firstPublish) await this.notifyAnswered(answer);
    }
    if (input.type === 'comment') await this.recompute.answer((row as CommunityCommentDocument).answer);
    if (input.type !== 'comment') await this.recompute.member(row.author);

    if (row.status === 'rejected') await this.afterReject(input, row);
  }

  private async afterReject(input: CommunityVerdictInput, row: CommunityTargetDocument) {
    const reasonCode = input.reasonCode ?? null;
    const member = await this.memberModel.findById(row.author).select('user').lean();
    if (member && reasonCode) {
      const post = input.type === 'post' ? (row as CommunityPostDocument) : await this.targets.posts.findById(this.targets.postOf(input.type, row)).select('title').lean();
      this.notify.communityRejected(
        { type: input.type, id: row._id as Types.ObjectId, post: this.targets.postOf(input.type, row), title: post?.title ?? '', reasonCode, at: new Date() },
        member.user,
      );
    }
    if (reasonCode && COMMUNITY_STRIKE_REASONS.has(reasonCode)) await this.strike(row.author);
  }

  private async strike(memberId: Types.ObjectId) {
    const since = new Date(Date.now() - COMMUNITY_STRIKES.windowMs);
    const strikes = await this.logModel.countDocuments({
      member: memberId,
      action: { $in: ['reject', 'revision_reject'] },
      reasonCode: { $in: [...COMMUNITY_STRIKE_REASONS] },
      createdAt: { $gte: since },
    });
    if (strikes < COMMUNITY_STRIKES.count) return;

    const until = new Date(Date.now() + COMMUNITY_STRIKES.banMs);
    const banned = await this.memberModel.findOneAndUpdate(
      { _id: memberId, $or: [{ ban: null }, { 'ban.permanent': false, 'ban.until': { $lt: until } }] },
      { $set: { ban: { until, permanent: false, reason: 'حظر تلقائي: ٣ مشاركات مرفوضة بسبب إساءة أو إعلان خلال ٣٠ يومًا', by: null, at: new Date() } } },
    );
    if (banned) {
      await this.logModel.create({ targetType: 'member', target: memberId, member: memberId, action: 'auto_ban', by: 'system' });
      this.logger.warn(`community auto-ban · member ${String(memberId)}`);
    }
  }

  private async notifyAnswered(answer: CommunityAnswerDocument) {
    const post = await this.targets.posts.findById(answer.post).select('title author status').lean();
    if (!post || post.status !== 'published') return;
    const followers = await this.followModel.find({ post: answer.post }).distinct('member');
    const memberIds = [...new Set([String(post.author), ...followers.map(String)])].filter((id) => id !== String(answer.author));
    if (!memberIds.length) return;
    const users = await this.memberModel.find({ _id: { $in: memberIds.map((id) => new Types.ObjectId(id)) } }).distinct('user');
    this.notify.communityAnswered({ _id: post._id, title: post.title }, answer._id, users);
  }

  private async log(input: CommunityVerdictInput, row: CommunityTargetDocument, action: CommunityLogAction) {
    await this.logModel.create({
      targetType: input.type,
      target: row._id,
      member: row.author,
      action,
      by: input.by,
      admin: input.admin ? new Types.ObjectId(input.admin) : null,
      reasonCode: input.reasonCode ?? null,
      note: input.note ?? null,
    });
  }
}
