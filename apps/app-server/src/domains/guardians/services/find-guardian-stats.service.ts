import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GuardianLink, GuardianLinkDocument } from '../schemas/guardian-link.schema';
import { GuardianReport, GuardianReportDocument } from '../schemas/guardian-report.schema';
import { GuardianLinkStatus } from '@academyos/enums';

@Injectable()
export class FindGuardianStatsService {
  constructor(
    @InjectModel(GuardianLink.name) private readonly links: Model<GuardianLinkDocument>,
    @InjectModel(GuardianReport.name) private readonly reports: Model<GuardianReportDocument>,
  ) {}

  async execute(platformId: string, fromDay: string, toDay: string) {
    const platform = new Types.ObjectId(platformId);
    const [linked, students, pending, sent, opened] = await Promise.all([
      this.links.countDocuments({ platform, status: GuardianLinkStatus.APPROVED }),
      this.links.distinct('student', { platform, status: GuardianLinkStatus.APPROVED }).then((rows) => rows.length),
      this.links.countDocuments({ platform, status: GuardianLinkStatus.PENDING }),
      this.reports.countDocuments({ platform, day: { $gte: fromDay, $lte: toDay } }),
      this.reports.countDocuments({ platform, day: { $gte: fromDay, $lte: toDay }, openedAt: { $ne: null } }),
    ]);
    return { linked, students, pending, reports: sent, opened, openRate: sent ? opened / sent : null };
  }
}
