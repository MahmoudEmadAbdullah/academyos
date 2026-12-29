import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GUARDIAN_REPORT_HISTORY } from 'src/shared/constants';
import { GuardianLink, GuardianLinkDocument } from '../schemas/guardian-link.schema';
import { GuardianReport, GuardianReportChild, GuardianReportDocument } from '../schemas/guardian-report.schema';
import { GuardianLinkStatus, GuardianReportEmail } from '@academyos/enums';

const oid = (id: string | Types.ObjectId) => new Types.ObjectId(String(id));

export interface GuardianReportLogRow {
  _id: string;
  day: string;
  email: string;
  children: string[];
  emailStatus: GuardianReportEmail;
  openedAt: Date | null;
  createdAt: Date | null;
}

@Injectable()
export class GuardianReportsService {
  constructor(
    @InjectModel(GuardianReport.name) private readonly reportModel: Model<GuardianReportDocument>,
    @InjectModel(GuardianLink.name) private readonly linkModel: Model<GuardianLinkDocument>,
  ) {}

  async log(platformId: string, page: number, limit = 20): Promise<{ rows: GuardianReportLogRow[]; total: number }> {
    const filter = { platform: oid(platformId) };
    const [rows, total] = await Promise.all([
      this.reportModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((Math.max(page, 1) - 1) * limit)
        .limit(limit)
        .select('day email children.name emailStatus openedAt createdAt')
        .lean(),
      this.reportModel.countDocuments(filter),
    ]);
    return {
      rows: rows.map((row) => ({
        _id: String(row._id),
        day: row.day,
        email: row.email,
        children: (row.children ?? []).map((child) => child.name),
        emailStatus: row.emailStatus,
        openedAt: row.openedAt ?? null,
        createdAt: row.createdAt ?? null,
      })),
      total,
    };
  }

  async forGuardian(platformId: string, accountId: string, email: string): Promise<GuardianReportDocument[]> {
    const allowed = await this.allowedLinks(platformId, accountId, email);
    const rows = await this.reportModel.find({ platform: oid(platformId), email }).sort({ to: -1 }).limit(GUARDIAN_REPORT_HISTORY).exec();
    return rows.map((row) => this.trim(row, allowed)).filter((row) => row.children.length);
  }

  async one(platformId: string, accountId: string, email: string, reportId: string): Promise<GuardianReportDocument> {
    const row = Types.ObjectId.isValid(reportId) ? await this.reportModel.findOne({ _id: oid(reportId), platform: oid(platformId), email }).exec() : null;
    const trimmed = row ? this.trim(row, await this.allowedLinks(platformId, accountId, email)) : null;
    if (!trimmed?.children.length) throw new NotFoundException('التقرير غير موجود');
    if (!row!.openedAt) await this.reportModel.updateOne({ _id: row!._id, openedAt: null }, { $set: { openedAt: new Date() } });
    return trimmed;
  }

  async setEmailMuted(platformId: string, accountId: string, email: string, muted: boolean): Promise<boolean> {
    await this.linkModel.updateMany(this.mine(platformId, accountId, email), { $set: { reportEmailMuted: muted } });
    return muted;
  }

  async emailMuted(platformId: string, accountId: string, email: string): Promise<boolean> {
    const links = await this.linkModel.find(this.mine(platformId, accountId, email)).select('reportEmailMuted').lean();
    return links.length > 0 && links.every((link) => link.reportEmailMuted);
  }

  private async allowedLinks(platformId: string, accountId: string, email: string): Promise<Set<string>> {
    const links = await this.linkModel.find(this.mine(platformId, accountId, email)).select('_id').lean();
    return new Set(links.map((link) => String(link._id)));
  }

  private mine(platformId: string, accountId: string, email: string) {
    return {
      platform: oid(platformId),
      status: GuardianLinkStatus.APPROVED,
      $or: [{ account: oid(accountId) }, { email: email.toLowerCase(), account: null }],
    };
  }

  private trim(row: GuardianReportDocument, allowed: Set<string>): GuardianReportDocument {
    row.children = row.children.filter((child: GuardianReportChild) => allowed.has(String(child.link)));
    return row;
  }
}
