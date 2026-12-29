import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CommunityMember, CommunityMemberDocument } from '../schemas';
import { COMMUNITY_AI } from 'src/shared/constants';
import { CommunityTargetsService } from './community-targets.service';
import { QueueCommunityModerationService } from './queue-community-moderation.service';
import { COMMUNITY_TARGET_TYPES } from '@academyos/constants';

const BATCH = 100;

@Injectable()
export class SweepCommunityModerationService {
  constructor(
    private readonly targets: CommunityTargetsService,
    private readonly queue: QueueCommunityModerationService,
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
  ) {}

  async execute(): Promise<number> {
    const stale = new Date(Date.now() - COMMUNITY_AI.retryAfterMs);
    let sent = 0;
    for (const type of COMMUNITY_TARGET_TYPES) {
      const model = this.targets.model(type);
      const rows = await model
        .find({ status: 'pending', $or: [{ 'moderation.queuedAt': null }, { 'moderation.queuedAt': { $lt: stale } }] })
        .select('_id')
        .limit(BATCH)
        .lean();
      for (const row of rows) await this.queue.execute(type, row._id, { staff: false });
      sent += rows.length;

      if (type === 'comment') continue;
      const revisions = await model
        .find({ 'revision.state': 'pending', $or: [{ 'revision.moderation.queuedAt': null }, { 'revision.moderation.queuedAt': { $lt: stale } }] })
        .select('_id')
        .limit(BATCH)
        .lean();
      for (const row of revisions) await this.queue.execute(type, row._id, { staff: false, revision: true });
      sent += revisions.length;
    }

    const profiles = await this.memberModel
      .find({ 'profileReview.state': 'pending', $or: [{ 'profileReview.moderation.queuedAt': null }, { 'profileReview.moderation.queuedAt': { $lt: stale } }] })
      .select('_id')
      .limit(BATCH)
      .lean();
    for (const row of profiles) await this.queue.profile(row._id);
    return sent + profiles.length;
  }
}
