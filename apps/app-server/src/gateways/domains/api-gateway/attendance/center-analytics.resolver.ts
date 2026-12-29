import { UseGuards } from '@nestjs/common';
import { Args, Field, Float, ID, Int, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { SummarizePlatformStudentsService } from 'src/domains/accounts/platform-accounts/services';
import { FindCenterStatsService } from 'src/domains/attendance/attendance/services';
import { GetLearningOverviewService } from 'src/domains/exams/exams/services';
import { FindGuardianStatsService } from 'src/domains/guardians/services';
import { FindAtRiskStudentsService } from 'src/domains/retention/services/find-at-risk-students.service';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services/resolve-platform-currency.service';
import { periodLength } from 'src/domains/events/events/utils/period-range.util';
import { pastDayKeys } from 'src/domains/events/events/utils/day-key.util';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { TuitionReportService } from 'src/domains/tuition/tuition/services';
import { endOfCairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { CurrentPlatform, CurrentPlatformAccess, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AnalyticsPeriod, ExamKind, PlatformAction } from '@academyos/enums';

@ObjectType('ApiCenterAttendanceDay')
class ApiCenterAttendanceDay {
  @Field(() => String) day: string;
  @Field(() => Float, { nullable: true }) rate: number | null;
  @Field(() => Int) marked: number;
}

@ObjectType('ApiCenterWeakGroup')
class ApiCenterWeakGroup {
  @Field(() => ID) group: string;
  @Field(() => String) name: string;
  @Field(() => Float) rate: number;
  @Field(() => Int) absent: number;
  @Field(() => Int) marked: number;
}

@ObjectType('ApiCenterAttendance')
class ApiCenterAttendance {
  @Field(() => Float, { nullable: true }) rate: number | null;
  @Field(() => Float, { nullable: true }) previousRate: number | null;
  @Field(() => Int) present: number;
  @Field(() => Int) late: number;
  @Field(() => Int) absent: number;
  @Field(() => Int) excused: number;
  @Field(() => [ApiCenterAttendanceDay], { description: 'الأقدم أولًا، وكل يوم موجود' }) days: ApiCenterAttendanceDay[];
  @Field(() => [ApiCenterWeakGroup], { description: 'أقل ٣ مجموعات حضورًا (١٠ تسجيلات على الأقل)' }) weakGroups: ApiCenterWeakGroup[];
  @Field(() => Int, { description: 'حصص خلصت من غير تسجيل حضور' }) missing: number;
}

@ObjectType('ApiCenterSessions')
class ApiCenterSessions {
  @Field(() => Int) held: number;
  @Field(() => Int) previousHeld: number;
  @Field(() => Int) cancelled: number;
  @Field(() => Int) minutes: number;
  @Field(() => Int) previousMinutes: number;
  @Field(() => Int) online: number;
}

@ObjectType('ApiCenterFees')
class ApiCenterFees {
  @Field(() => String, { description: 'أول يوم محسوب — تقرير التحصيل سقفه ٩٢ يوم' }) from: string;
  @Field(() => Float) collectedMinor: number;
  @Field(() => Float) previousMinor: number;
  @Field(() => Float, { nullable: true }) change: number | null;
  @Field(() => Float, { nullable: true }) rate: number | null;
  @Field(() => Float) expectedMinor: number;
  @Field(() => Float) arrearsMinor: number;
  @Field(() => Int) arrearsStudents: number;
  @Field(() => Float) discountMinor: number;
  @Field(() => Int) discounts: number;
  @Field(() => String, { nullable: true }) currency: string | null;
}

@ObjectType('ApiCenterStudents')
class ApiCenterStudents {
  @Field(() => Int) total: number;
  @Field(() => Int) active: number;
  @Field(() => Int) suspended: number;
  @Field(() => Int, { description: 'انضمّوا في الفترة' }) joined: number;
  @Field(() => Int, { description: 'منهم أضافتهم الإدارة أو الاستقبال' }) joinedStaff: number;
  @Field(() => Int, { description: 'منهم سجّلوا بنفسهم — والباقي من قبل تسجيل المصدر' }) joinedSelf: number;
  @Field(() => Int) previousJoined: number;
  @Field(() => Int, { description: 'محتاجين متابعة دلوقتي (طلاب في خطر)' }) atRisk: number;
  @Field(() => Int) atRiskHigh: number;
}

@ObjectType('ApiCenterLearning')
class ApiCenterLearning {
  @Field(() => Int, { description: 'امتحانات اتفتحت في الفترة' }) exams: number;
  @Field(() => Int) homework: number;
  @Field(() => Int, { description: 'تسليمات الواجبات' }) homeworkSubmitted: number;
  @Field(() => Int, { description: 'تسليمات الامتحانات' }) examsSubmitted: number;
  @Field(() => Float, { nullable: true, description: 'متوسّط المصحّح ٠–١' }) average: number | null;
  @Field(() => Int) pending: number;
  @Field(() => Int) readyUnreleased: number;
}

@ObjectType('ApiCenterGuardians')
class ApiCenterGuardians {
  @Field(() => Int, { description: 'حسابات أولياء أمور مربوطة (معتمدة)' }) linked: number;
  @Field(() => Int, { description: 'طلاب ليهم وليّ أمر مربوط' }) students: number;
  @Field(() => Float, { nullable: true, description: 'منهم ÷ الطلاب النشطين' }) coverage: number | null;
  @Field(() => Int) pending: number;
  @Field(() => Int, { description: 'تقارير يومية في الفترة' }) reports: number;
  @Field(() => Int) opened: number;
  @Field(() => Float, { nullable: true }) openRate: number | null;
}

@ObjectType('ApiCenterAnalytics', { description: 'كل جزء `null` لو العضو مالوش صلاحية قسمه' })
class ApiCenterAnalytics {
  @Field(() => ApiCenterAttendance, { nullable: true }) attendance: ApiCenterAttendance | null;
  @Field(() => ApiCenterSessions, { nullable: true }) sessions: ApiCenterSessions | null;
  @Field(() => ApiCenterFees, { nullable: true }) fees: ApiCenterFees | null;
  @Field(() => ApiCenterStudents, { nullable: true }) students: ApiCenterStudents | null;
  @Field(() => ApiCenterLearning, { nullable: true }) learning: ApiCenterLearning | null;
  @Field(() => ApiCenterGuardians, { nullable: true }) guardians: ApiCenterGuardians | null;
}

@ObjectType('ApiCenterAnalyticsResponse')
class ApiCenterAnalyticsResponse extends BaseResponse {
  @Field(() => ApiCenterAnalytics) data: ApiCenterAnalytics;
}

@Resolver()
export class CenterAnalyticsResolver {
  constructor(
    private readonly findCenterStatsService: FindCenterStatsService,
    private readonly tuitionReportService: TuitionReportService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
    private readonly summarizePlatformStudentsService: SummarizePlatformStudentsService,
    private readonly findAtRiskStudentsService: FindAtRiskStudentsService,
    private readonly getLearningOverviewService: GetLearningOverviewService,
    private readonly findGuardianStatsService: FindGuardianStatsService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ANALYTICS_READ)
  @Query(() => ApiCenterAnalyticsResponse, { name: 'centerAnalytics', description: 'الحضور والحصص والرسوم في فترة — كل جزء بصلاحية قسمه' })
  async centerAnalytics(
    @Args('period', { type: () => AnalyticsPeriod, defaultValue: AnalyticsPeriod.LAST_30_DAYS }) period: AnalyticsPeriod,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiCenterAnalyticsResponse> {
    const id = String(platform._id);
    const can = (action: PlatformAction) => access.isOwner || access.actions.includes(action);
    const now = new Date();
    const length = periodLength(period, now);
    const keys = pastDayKeys(length * 2, now);
    const days = keys.slice(0, length).reverse();
    const previousDays = keys.slice(length).reverse();
    const range = (list: string[]) => [startOfCairoDay(list[0]), endOfCairoDay(list[list.length - 1])] as const;

    const wantStats = can(PlatformAction.PLATFORM_ATTENDANCE_READ) || can(PlatformAction.PLATFORM_SCHEDULE_READ);
    const wantFees = can(PlatformAction.PLATFORM_TUITION_MANAGE);
    const currency = wantFees ? await this.resolvePlatformCurrencyService.execute(platform) : null;
    const wantStudents = can(PlatformAction.PLATFORM_STUDENTS_READ);
    const wantGuardians = access.isOwner || can(PlatformAction.PLATFORM_GUARDIAN_LINKS) || can(PlatformAction.PLATFORM_GUARDIAN_REPORTS);
    const [current, previous, report, summary, joined, previousJoined, atRisk, learning, guardians] = await Promise.all([
      wantStats ? this.findCenterStatsService.execute(id, ...range(days), days, now) : null,
      wantStats ? this.findCenterStatsService.execute(id, ...range(previousDays), previousDays, now) : null,
      wantFees ? this.tuitionReportService.execute(id, currency, { from: days[0], to: days[days.length - 1] }, now) : null,
      wantStudents || wantGuardians ? this.summarizePlatformStudentsService.execute(id) : null,
      wantStudents ? this.summarizePlatformStudentsService.joinedBetween(id, ...range(days)) : null,
      wantStudents ? this.summarizePlatformStudentsService.joinedBetween(id, ...range(previousDays)) : null,
      wantStudents ? this.findAtRiskStudentsService.execute(id, { limit: 1 }).then((result) => result.summary) : null,
      can(PlatformAction.PLATFORM_EXAMS_READ) ? this.getLearningOverviewService.execute(id, period, now) : null,
      wantGuardians ? this.findGuardianStatsService.execute(id, days[0], days[days.length - 1]) : null,
    ]);
    const submittedOf = (homework: boolean) =>
      (learning?.exams ?? []).filter((row) => (row.exam.kind === ExamKind.HOMEWORK) === homework).reduce((sum, row) => sum + row.submitted, 0);

    return {
      success: true,
      message: 'تم',
      data: {
        attendance:
          current && previous && can(PlatformAction.PLATFORM_ATTENDANCE_READ) ? { ...current.attendance, previousRate: previous.attendance.rate } : null,
        sessions:
          current && previous && can(PlatformAction.PLATFORM_SCHEDULE_READ)
            ? { ...current.sessions, previousHeld: previous.sessions.held, previousMinutes: previous.sessions.minutes }
            : null,
        fees: report
          ? {
              from: report.from,
              collectedMinor: report.totals.collectedMinor,
              previousMinor: report.totals.previousMinor,
              change: report.totals.change,
              rate: report.totals.rate,
              expectedMinor: report.totals.expectedMinor,
              arrearsMinor: report.totals.arrearsMinor,
              arrearsStudents: report.totals.arrearsStudents,
              discountMinor: report.totals.discountMinor,
              discounts: report.totals.discounts,
              currency,
            }
          : null,
        students:
          wantStudents && summary && joined != null && previousJoined != null && atRisk
            ? {
                total: summary.total,
                active: summary.active,
                suspended: summary.suspended,
                joined: joined.total,
                joinedStaff: joined.staff,
                joinedSelf: joined.self,
                previousJoined: previousJoined.total,
                atRisk: atRisk.total,
                atRiskHigh: atRisk.high,
              }
            : null,
        learning: learning
          ? {
              exams: learning.totals.exams,
              homework: learning.totals.homework,
              homeworkSubmitted: submittedOf(true),
              examsSubmitted: submittedOf(false),
              average: learning.totals.average,
              pending: learning.totals.pending,
              readyUnreleased: learning.totals.readyUnreleased,
            }
          : null,
        guardians: guardians
          ? { ...guardians, coverage: summary?.active ? Math.min(1, guardians.students / summary.active) : null }
          : null,
      },
    };
  }
}
