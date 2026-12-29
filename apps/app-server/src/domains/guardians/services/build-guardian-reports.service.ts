import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { FindPlatformAccountNamesService } from 'src/domains/accounts/platform-accounts/services';
import { FindStudentExamsService } from 'src/domains/exams/attempts/services';
import { GUARDIAN_PAGE_PATH, GUARDIAN_REPORT_DUE_HOURS, GUARDIAN_REPORT_MAX_WINDOW_DAYS, SupportedLocale } from 'src/shared/constants';
import { cairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services';
import { GuardianLink, GuardianLinkDocument } from '../schemas/guardian-link.schema';
import { GuardianReport, GuardianReportChild, GuardianReportDocument } from '../schemas/guardian-report.schema';
import {
  buildGuardianReport,
  GuardianChildReport,
  PeriodSummary,
  periodIsEmpty,
  ReportLesson,
  ReportRecord,
  reportIsEmpty,
  reportPeriods,
  ReportWindow,
  summarizePeriod,
} from '../utils/guardian-report.util';
import { AttendanceStatus, GuardianLinkStatus, GuardianReportEmail } from '@academyos/enums';

const DAY_MS = 86_400_000;
const oid = (id: string | Types.ObjectId) => new Types.ObjectId(String(id));

@Injectable()
export class BuildGuardianReportsService {
  private readonly logger = new Logger(BuildGuardianReportsService.name);

  constructor(
    @InjectModel(GuardianLink.name) private readonly linkModel: Model<GuardianLinkDocument>,
    @InjectModel(GuardianReport.name) private readonly reportModel: Model<GuardianReportDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly findStudentExamsService: FindStudentExamsService,
    private readonly findPlatformAccountNamesService: FindPlatformAccountNamesService,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
  ) {}

  async run(platformId: Types.ObjectId, now = new Date()): Promise<number> {
    const links = await this.linkModel.find({ platform: platformId, status: GuardianLinkStatus.APPROVED }).lean();
    const byEmail = new Map<string, typeof links>();
    for (const link of links) byEmail.set(link.email, [...(byEmail.get(link.email) ?? []), link]);
    const names = await this.findPlatformAccountNamesService.execute(String(platformId), links.map((link) => String(link.student)));
    const day = cairoDay(now);
    const periods = reportPeriods(day);
    let written = 0;

    for (const [email, mine] of byEmail) {
      try {
        const last = await this.reportModel.findOne({ platform: platformId, email }).sort({ to: -1 }).select('to day').lean();
        if (last?.day === day) continue;
        const window = this.windowOf(last?.to ?? null, now);
        const children: GuardianReportChild[] = [];
        for (const link of mine) {
          const student = String(link.student);
          const report = await this.childReport(String(platformId), student, window);
          const weekly = periods.weekly ? await this.period(String(platformId), student, periods.weekly, now) : null;
          const monthly = periods.monthly ? await this.period(String(platformId), student, periods.monthly, now) : null;
          if (reportIsEmpty(report) && !weekly && !monthly) continue;
          children.push({ ...report, weekly, monthly, link: link._id, student: link.student, name: names.get(student) ?? '—' });
        }
        if (!children.length) continue;

        const muted = mine.every((link) => link.reportEmailMuted);
        const saved = await this.reportModel
          .create({
            platform: platformId,
            email,
            day,
            from: window.from,
            to: window.to,
            children,
            emailStatus: muted ? GuardianReportEmail.MUTED : GuardianReportEmail.PENDING,
          })
          .catch((error: { code?: number }) => {
            if (error.code === 11000) return null;
            throw error;
          });
        if (!saved) continue;
        written += 1;
        if (!muted) await this.send(saved);
      } catch (error) {
        this.logger.warn(`guardian report not built · ${email} · ${(error as Error).message}`);
      }
    }
    return written;
  }

  async preview(platformId: string, studentId: string, now = new Date()): Promise<{ window: ReportWindow; report: GuardianChildReport; empty: boolean }> {
    const window = this.windowOf(null, now);
    const report = await this.childReport(platformId, studentId, window);
    return { window, report, empty: reportIsEmpty(report) };
  }

  private async period(platformId: string, studentId: string, firstDay: string, now: Date): Promise<PeriodSummary | null> {
    const window = { from: startOfCairoDay(firstDay), to: now };
    const summary = summarizePeriod(await this.childReport(platformId, studentId, window), window);
    return periodIsEmpty(summary) ? null : summary;
  }

  private windowOf(lastTo: Date | null, now: Date): ReportWindow {
    const floor = new Date(now.getTime() - GUARDIAN_REPORT_MAX_WINDOW_DAYS * DAY_MS);
    const from = lastTo ? (lastTo > floor ? lastTo : floor) : new Date(now.getTime() - DAY_MS);
    return { from, to: now };
  }

  private async childReport(platformId: string, studentId: string, window: ReportWindow): Promise<GuardianChildReport> {
    const [records, lessons, assessments] = await Promise.all([
      this.records(platformId, studentId, window),
      this.lessons(platformId, studentId, window),
      this.findStudentExamsService.execute(platformId, studentId, null),
    ]);
    return buildGuardianReport({ records, lessons, assessments }, window, GUARDIAN_REPORT_DUE_HOURS);
  }

  private async records(platformId: string, studentId: string, window: ReportWindow): Promise<ReportRecord[]> {
    const platform = oid(platformId);
    const sessions = this.connection.model<{ title: string; startsAt: Date; attendanceClosedAt: Date | null }>('ClassSession');
    const closed = await sessions
      .find({ platform, deleted: false, attendanceClosedAt: { $gte: window.from, $lt: window.to } })
      .select('_id')
      .lean();
    const rows = await this.connection
      .model<{ session: Types.ObjectId; status: AttendanceStatus; lateMinutes: number; edits: ReportRecord['edits'] }>('AttendanceRecord')
      .find({
        platform,
        platformAccount: oid(studentId),
        $or: [{ session: { $in: closed.map((row) => row._id) } }, { 'edits.at': { $gte: window.from, $lt: window.to } }],
      })
      .select('session status lateMinutes edits')
      .lean();
    if (!rows.length) return [];
    const info = await sessions.find({ _id: { $in: rows.map((row) => row.session) }, platform }).select('title startsAt attendanceClosedAt').lean();
    const byId = new Map(info.map((row) => [String(row._id), row]));
    return rows
      .filter((row) => byId.has(String(row.session)))
      .map((row) => {
        const session = byId.get(String(row.session))!;
        return {
          title: session.title,
          startsAt: session.startsAt,
          closedAt: session.attendanceClosedAt ?? null,
          status: row.status,
          lateMinutes: row.lateMinutes ?? 0,
          edits: (row.edits ?? []).map((edit) => ({ at: edit.at, from: edit.from ?? null, to: edit.to })),
        };
      });
  }

  private async lessons(platformId: string, studentId: string, window: ReportWindow): Promise<ReportLesson[]> {
    const rows = await this.connection
      .model<{ lesson: Types.ObjectId; course: Types.ObjectId; completedAt: Date | null }>('LessonProgress')
      .find({ platform: oid(platformId), platformAccount: oid(studentId), completedAt: { $gte: window.from, $lt: window.to } })
      .select('lesson course completedAt')
      .lean();
    if (!rows.length) return [];
    const [lessons, courses] = await Promise.all([
      this.connection.model<{ title: string }>('Lesson').find({ _id: { $in: rows.map((row) => row.lesson) } }).select('title').lean(),
      this.connection.model<{ title: string }>('Course').find({ _id: { $in: rows.map((row) => row.course) } }).select('title').lean(),
    ]);
    const lessonOf = new Map(lessons.map((row) => [String(row._id), row.title]));
    const courseOf = new Map(courses.map((row) => [String(row._id), row.title]));
    return rows
      .filter((row) => lessonOf.has(String(row.lesson)))
      .map((row) => ({ title: lessonOf.get(String(row.lesson))!, course: courseOf.get(String(row.course)) ?? '', completedAt: row.completedAt }));
  }

  private async send(report: GuardianReportDocument): Promise<void> {
    const claimed = await this.reportModel.updateOne({ _id: report._id, emailClaimedAt: null }, { $set: { emailClaimedAt: new Date() } });
    if (!claimed.modifiedCount) return;
    const names = report.children.map((child) => child.name);
    const path = `${GUARDIAN_PAGE_PATH}?report=${String(report._id)}`;
    await this.sendStudentNoticeService.toEmail({
      platform: report.platform,
      email: report.email,
      copy: (locale: SupportedLocale) =>
        locale === 'en'
          ? {
              subject: 'Your children’s follow-up report is ready',
              title: 'Daily follow-up report',
              lines: [`Today's report for ${names.join(', ')} is ready.`, 'Sign in with this email to view attendance, lessons, and announced results.', 'You can stop these emails from the guardians page.'],
              action: { label: 'View the report', path },
            }
          : {
              subject: 'تقرير متابعة أبنائك جاهز',
              title: 'تقرير المتابعة اليومي',
              lines: [`تقرير اليوم عن ${names.join('، ')} جاهز.`, 'سجّل الدخول بهذا البريد لعرض الحضور والدروس والنتائج المعلنة.', 'يمكنك إيقاف هذه الرسائل من صفحة أولياء الأمور.'],
              action: { label: 'عرض التقرير', path },
            },
    });
    await this.reportModel.updateOne({ _id: report._id }, { $set: { emailStatus: GuardianReportEmail.SENT } });
  }
}
