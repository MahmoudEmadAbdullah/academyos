import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { COMMUNITY_AUTO_HIDE_REPORTS, COMMUNITY_REPORTER_MIN_AGE_MS } from 'src/shared/constants';
import { CommunityReport, CommunityReportDocument } from '../schemas';
import { normalizeCommunityBody } from '../utils/community.util';
import { ApplyCommunityVerdictService } from './apply-community-verdict.service';
import { CheckCommunityRateService } from './check-community-rate.service';
import { CommunityActorService } from './community-actor.service';
import { CommunityTargetsService } from './community-targets.service';
import {
  COMMUNITY_LIMITS,
  COMMUNITY_REPORT_REASONS,
  CommunityReportReason,
  CommunityTargetType,
} from '@academyos/constants';

@Injectable()
export class ReportCommunityContentService {
  constructor(
    @InjectModel(CommunityReport.name) private readonly reportModel: Model<CommunityReportDocument>,
    private readonly actorService: CommunityActorService,
    private readonly targets: CommunityTargetsService,
    private readonly rate: CheckCommunityRateService,
    private readonly applyVerdict: ApplyCommunityVerdictService,
  ) {}

  async execute(userId: string, input: { type: CommunityTargetType; id: string; reason: CommunityReportReason; note?: string | null }): Promise<void> {
    if (!(COMMUNITY_REPORT_REASONS as readonly string[]).includes(input.reason)) throw new BadRequestException('يُرجى اختيار سبب البلاغ');
    const actor = await this.actorService.execute(userId, 'read');
    const row = await this.targets.find(input.type, input.id);
    if (row.status !== 'published') throw new NotFoundException('المحتوى غير موجود');
    if (String(row.author) === actor.memberId) throw new BadRequestException('لا يمكنك الإبلاغ عن مشاركتك');

    const filter = { reporter: actor.member._id, targetType: input.type, target: row._id };
    if (await this.reportModel.exists(filter)) return;
    await this.rate.execute(actor, 'report');

    const note = input.note ? normalizeCommunityBody(input.note).slice(0, COMMUNITY_LIMITS.reportNote) || null : null;
    const counts = actor.access.staff || (actor.access.joinedAt ? Date.now() - actor.access.joinedAt.getTime() >= COMMUNITY_REPORTER_MIN_AGE_MS : false);
    try {
      await this.reportModel.create({ ...filter, post: this.targets.postOf(input.type, row), reason: input.reason, note, counts });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return;
      throw error;
    }

    const [open, weighty] = await Promise.all([
      this.reportModel.countDocuments({ targetType: input.type, target: row._id, status: 'open' }),
      this.reportModel.countDocuments({ targetType: input.type, target: row._id, status: 'open', counts: true }),
    ]);
    await this.targets.model(input.type).updateOne({ _id: row._id }, { $set: { openReports: open } });
    if (weighty >= COMMUNITY_AUTO_HIDE_REPORTS) {
      await this.applyVerdict.execute({ type: input.type, id: String(row._id), action: 'review', by: 'system', logAs: 'auto_hide', note: `${weighty} بلاغات` });
    }
  }
}
