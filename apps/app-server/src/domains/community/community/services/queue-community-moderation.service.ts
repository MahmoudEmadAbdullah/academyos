import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import { communityAiDailyMax } from 'src/shared/constants';
import { CommunityMember, CommunityMemberDocument, CommunityModerationLog, CommunityModerationLogDocument } from '../schemas';
import { ApplyCommunityVerdictService } from './apply-community-verdict.service';
import { ApplyProfileVerdictService } from './apply-profile-verdict.service';
import { CommunityTargetsService } from './community-targets.service';
import { CommunityTargetType } from '@academyos/constants';

export interface CommunityModerationMessage {
  type: CommunityTargetType | 'profile';
  id: string;
}

@Injectable()
export class QueueCommunityModerationService {
  private readonly logger = new Logger(QueueCommunityModerationService.name);

  constructor(
    private readonly targets: CommunityTargetsService,
    private readonly applyVerdict: ApplyCommunityVerdictService,
    private readonly rabbitMqService: RabbitMqService,
    @InjectModel(CommunityModerationLog.name) private readonly logModel: Model<CommunityModerationLogDocument>,
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    private readonly applyProfile: ApplyProfileVerdictService,
  ) {}

  async execute(type: CommunityTargetType, id: unknown, options: { staff: boolean; revision?: boolean }): Promise<void> {
    const target = String(id);
    if (options.staff) {
      await this.applyVerdict.execute({ type, id: target, action: 'approve', by: 'system', revision: options.revision, note: 'فريق أكاديمي أو إس' });
      return;
    }

    if (await this.capped()) {
      await this.applyVerdict.execute({ type, id: target, action: 'review', by: 'system', revision: options.revision, note: 'تجاوز سقف المراجعة الآلية اليومي' });
      return;
    }

    const field = options.revision ? 'revision.moderation.queuedAt' : 'moderation.queuedAt';
    await this.push({ type, id: target }, () => this.targets.model(type).updateOne({ _id: new Types.ObjectId(target) }, { $set: { [field]: new Date() } }));
  }

  async profile(memberId: unknown): Promise<void> {
    const id = String(memberId);
    if (await this.capped()) {
      await this.applyProfile.execute({ member: id, action: 'review', by: 'system', note: 'تجاوز سقف المراجعة الآلية اليومي' });
      return;
    }
    await this.push({ type: 'profile', id }, () =>
      this.memberModel.updateOne({ _id: new Types.ObjectId(id) }, { $set: { 'profileReview.moderation.queuedAt': new Date() } }),
    );
  }

  private async capped(): Promise<boolean> {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return (await this.logModel.countDocuments({ by: 'ai', createdAt: { $gte: since } })) >= communityAiDailyMax();
  }

  private async push(message: CommunityModerationMessage, mark: () => Promise<unknown>): Promise<void> {
    await mark();
    await this.rabbitMqService.pushToQueue(QUEUES.COMMUNITY_MODERATION, message, { useDLQ: true }).catch((error: Error) => {
      this.logger.warn(`community moderation not queued · ${message.type} ${message.id} · ${error.message}`);
    });
  }
}
