import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { CommunityMember, CommunityMemberDocument, CommunityModerationLog, CommunityModerationLogDocument } from '../schemas';
import { CommunityReasonCode } from '@academyos/constants';

export interface ProfileVerdictInput {
  member: string;
  action: 'approve' | 'reject' | 'review';
  by: 'ai' | 'admin' | 'system';
  admin?: string | null;
  reasonCode?: CommunityReasonCode | null;
  note?: string | null;
  score?: number | null;
}

@Injectable()
export class ApplyProfileVerdictService {
  constructor(
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    @InjectModel(CommunityModerationLog.name) private readonly logModel: Model<CommunityModerationLogDocument>,
    private readonly notify: NotifyService,
  ) {}

  async execute(input: ProfileVerdictInput): Promise<CommunityMemberDocument | null> {
    const states = input.by === 'admin' ? ['pending', 'review', 'rejected'] : ['pending'];
    const current = await this.memberModel.findOne({ _id: new Types.ObjectId(input.member), 'profileReview.state': { $in: states } });
    if (!current?.profileReview) return null;
    const review = current.profileReview;

    const moderation = {
      by: input.by,
      verdict: input.action,
      reasonCode: input.action === 'reject' ? (input.reasonCode ?? null) : null,
      score: input.score ?? null,
      note: input.note ?? null,
      at: new Date(),
      admin: input.admin ? new Types.ObjectId(input.admin) : null,
      attempts: review.moderation?.attempts ?? 0,
      queuedAt: null,
    };
    const update =
      input.action === 'approve'
        ? { $set: { headline: review.headline, bio: review.bio, links: review.links, profileReview: null } }
        : { $set: { 'profileReview.state': input.action === 'reject' ? 'rejected' : 'review', 'profileReview.moderation': moderation } };

    const row = await this.memberModel.findOneAndUpdate({ _id: current._id, 'profileReview.state': review.state, 'profileReview.at': review.at }, update, { new: true });
    if (!row) return null;

    await this.logModel.create({
      targetType: 'member',
      target: row._id,
      member: row._id,
      action: input.action === 'approve' ? 'profile_approve' : input.action === 'reject' ? 'profile_reject' : 'profile_review',
      by: input.by,
      admin: input.admin ? new Types.ObjectId(input.admin) : null,
      reasonCode: moderation.reasonCode,
      note: input.note ?? null,
    });
    if (input.action === 'reject' && moderation.reasonCode) this.notify.communityProfileRejected(row._id, moderation.reasonCode, row.user, new Date());
    return row;
  }
}
