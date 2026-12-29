import { UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FindScopedStudentsService } from 'src/domains/courses/access/services';
import { BuildGuardianReportsService, GuardianReportsService } from 'src/domains/guardians/services';
import type { GuardianReportDocument } from 'src/domains/guardians/schemas/guardian-report.schema';
import type { GuardianChildReport, PeriodSummary } from 'src/domains/guardians/utils/guardian-report.util';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GuardianContext } from 'src/gateways/shared/context/gateway-context';
import { CurrentGuardian, CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { GuardianAuthGuard } from 'src/gateways/shared/guards/guardian-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  ApiGuardianReport,
  ApiGuardianReportChild,
  ApiGuardianReportLogResponse,
  ApiGuardianReportPreviewResponse,
  ApiGuardianReportResponse,
  ApiGuardianReportsResponse,
} from './guardian-reports.models';
import { PlatformAction } from '@academyos/enums';

const item = (row: { title: string; homework: boolean; score?: number; maxScore?: number; closesAt?: Date }) => ({
  title: row.title,
  homework: row.homework,
  score: row.score ?? null,
  maxScore: row.maxScore ?? null,
  closesAt: row.closesAt ?? null,
});

const toPeriod = (summary: PeriodSummary | null | undefined) => (summary ? { ...summary, from: new Date(summary.from), to: new Date(summary.to) } : null);

const toChild = (name: string, report: GuardianChildReport & { weekly?: PeriodSummary | null; monthly?: PeriodSummary | null }): ApiGuardianReportChild => ({
  name,
  weekly: toPeriod(report.weekly),
  monthly: toPeriod(report.monthly),
  attendance: report.attendance.map((row) => ({ ...row, startsAt: new Date(row.startsAt) })),
  lessons: report.lessons,
  results: report.results.map(item),
  submitted: report.submitted.map(item),
  missed: report.missed.map(item),
  due: report.due.map((row) => item({ ...row, closesAt: new Date(row.closesAt) })),
  updates: report.updates.map((row) =>
    row.kind === 'attendance'
      ? { kind: row.kind, title: row.title, date: new Date(row.date), statusFrom: row.from, statusTo: row.to, scoreFrom: null, scoreTo: null, maxScore: null }
      : { kind: row.kind, title: row.title, date: null, statusFrom: null, statusTo: null, scoreFrom: row.from, scoreTo: row.to, maxScore: row.maxScore },
  ),
});

const toReport = (row: GuardianReportDocument): ApiGuardianReport => ({
  _id: String(row._id),
  day: row.day,
  from: row.from,
  to: row.to,
  children: row.children.map((child) => toChild(child.name, child)),
});

@Resolver()
export class GuardianReportsResolver {
  constructor(
    private readonly guardianReportsService: GuardianReportsService,
    private readonly buildGuardianReportsService: BuildGuardianReportsService,
    private readonly findScopedStudentsService: FindScopedStudentsService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_GUARDIAN_REPORTS)
  @Query(() => ApiGuardianReportLogResponse, { name: 'guardianReportsLog', description: 'سجلّ التقارير اليومية — اتجمع واتبعت واتفتح، من غير محتوى' })
  async guardianReportsLog(
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiGuardianReportLogResponse> {
    const { rows, total } = await this.guardianReportsService.log(String(platform._id), page ?? 1);
    return { success: true, message: 'تم', rows, total };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_GUARDIAN_REPORTS)
  @Query(() => ApiGuardianReportPreviewResponse, { name: 'guardianReportPreview', description: 'معاينة تقرير طالب على آخر ٢٤ ساعة — من غير حفظ ولا إرسال' })
  async guardianReportPreview(
    @Args('student', { type: () => ID }) student: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiGuardianReportPreviewResponse> {
    await this.findScopedStudentsService.assert(String(platform._id), student);
    const { report, empty } = await this.buildGuardianReportsService.preview(String(platform._id), student);
    return { success: true, message: 'تم', report: toChild('', report), empty };
  }

  @UseGuards(GuardianAuthGuard)
  @Query(() => ApiGuardianReportsResponse, { name: 'guardianReports', description: 'تقارير وليّ الأمر — الأحدث أول' })
  async guardianReports(@Args('host') _host: string, @CurrentGuardian() guardian: GuardianContext): Promise<ApiGuardianReportsResponse> {
    const [rows, emailMuted] = await Promise.all([
      this.guardianReportsService.forGuardian(guardian.platform, guardian.account, guardian.email),
      this.guardianReportsService.emailMuted(guardian.platform, guardian.account, guardian.email),
    ]);
    return {
      success: true,
      message: 'تم',
      reports: rows.map((row) => ({ _id: String(row._id), day: row.day, children: row.children.map((child) => child.name), opened: Boolean(row.openedAt) })),
      emailMuted,
    };
  }

  @UseGuards(GuardianAuthGuard)
  @Query(() => ApiGuardianReportResponse, { name: 'guardianReport', description: 'تقرير واحد — بيعلّم أول فتحة' })
  async guardianReport(
    @Args('host') _host: string,
    @Args('report', { type: () => ID }) reportId: string,
    @CurrentGuardian() guardian: GuardianContext,
  ): Promise<ApiGuardianReportResponse> {
    const row = await this.guardianReportsService.one(guardian.platform, guardian.account, guardian.email, reportId);
    return { success: true, message: 'تم', report: toReport(row) };
  }

  @UseGuards(GuardianAuthGuard)
  @Mutation(() => BaseResponse, { name: 'setGuardianReportEmail', description: 'وليّ الأمر بيقفل أو يفتح بريد التقرير اليومي' })
  async setGuardianReportEmail(
    @Args('host') _host: string,
    @Args('muted') muted: boolean,
    @CurrentGuardian() guardian: GuardianContext,
  ): Promise<BaseResponse> {
    await this.guardianReportsService.setEmailMuted(guardian.platform, guardian.account, guardian.email, muted);
    return { success: true, message: muted ? 'تم إيقاف رسائل التقرير' : 'تم تفعيل رسائل التقرير' };
  }
}
