import { UseGuards } from '@nestjs/common';
import {
  Field,
  Float,
  Int,
  ObjectType,
  Query,
  Resolver,
} from '@nestjs/graphql';
import {
  ManageStudentCardsService,
  SummarizePlatformStudentsService,
} from 'src/domains/accounts/platform-accounts/services';
import { FindCenterStatsService } from 'src/domains/attendance/attendance/services';
import { pastDayKeys } from 'src/domains/events/events/utils/day-key.util';
import { FindAtRiskStudentsService } from 'src/domains/retention/services/find-at-risk-students.service';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services/resolve-platform-currency.service';
import { FindScopedStudentsService } from 'src/domains/courses/access/services';
import { FindClassSessionsService } from 'src/domains/courses/schedule/services';
import { GetLearningOverviewService } from 'src/domains/exams/exams/services';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import {
  TuitionCashService,
  TuitionFollowUpService,
  TuitionReportService,
} from 'src/domains/tuition/tuition/services';
import {
  cairoDay,
  endOfCairoDay,
  startOfCairoDay,
} from 'src/shared/utils/cairo-day.util';
import { inScope } from 'src/shared/utils/staff-scope.util';
import { cachedFor } from 'src/shared/utils/ttl-cache.util';
import { refId } from 'src/shared/utils/ref-id.util';
import {
  CourseScoped,
  CurrentPlatform,
  CurrentPlatformAccess,
  CurrentUser,
} from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AnalyticsPeriod, ClassSessionStatus, PlatformAction } from '@academyos/enums';

@ObjectType('ApiPulseStudents')
class ApiPulseStudents {
  @Field(() => Int) active: number;
  @Field(() => Int, { description: 'انضمّوا في آخر ٣٠ يوم' }) recent: number;
  @Field(() => Int, { nullable: true }) atRisk: number | null;
  @Field(() => Int, { nullable: true }) atRiskHigh: number | null;
}

@ObjectType('ApiPulseSessions')
class ApiPulseSessions {
  @Field(() => Int) total: number;
  @Field(() => Int) done: number;
  @Field(() => Int) live: number;
  @Field(() => Int) upcoming: number;
  @Field(() => Date, { nullable: true, description: 'بداية أقرب حصّة جاية' })
  next: Date | null;
}

@ObjectType('ApiPulseAttendance')
class ApiPulseAttendance {
  @Field(() => Float, { nullable: true }) rate: number | null;
  @Field(() => Float, { nullable: true }) previousRate: number | null;
  @Field(() => Int) present: number;
  @Field(() => Int) marked: number;
}

@ObjectType('ApiPulseMoney')
class ApiPulseMoney {
  @Field(() => Float) amountMinor: number;
  @Field(() => String, { nullable: true }) currency: string | null;
  @Field(() => Int, { description: 'إيصالات الدرج · طلاب عليهم رسوم' })
  count: number;
  @Field(() => Float, {
    nullable: true,
    description: 'نسبة التحصيل (للمحصّل هذا الشهر)',
  })
  rate: number | null;
  @Field(() => Float, {
    nullable: true,
    description: 'التغيّر عن الفترة السابقة',
  })
  change: number | null;
}

@ObjectType('ApiOverviewPulse', {
  description: 'كل جزء `null` لو العضو مالوش صلاحية قسمه — والمقيّد مالوش فلوس',
})
class ApiOverviewPulse {
  @Field(() => ApiPulseStudents, { nullable: true })
  students: ApiPulseStudents | null;
  @Field(() => ApiPulseSessions, { nullable: true })
  sessions: ApiPulseSessions | null;
  @Field(() => ApiPulseAttendance, { nullable: true, description: 'النهارده' })
  attendanceToday: ApiPulseAttendance | null;
  @Field(() => ApiPulseAttendance, {
    nullable: true,
    description: 'آخر ٧ أيام والسبعة اللي قبلها',
  })
  attendanceWeek: ApiPulseAttendance | null;
  @Field(() => ApiPulseMoney, {
    nullable: true,
    description: 'درج المنادي (اللي ماتقفلش)',
  })
  drawer: ApiPulseMoney | null;
  @Field(() => ApiPulseMoney, {
    nullable: true,
    description: 'المتبقّي على الطلاب هذا الشهر',
  })
  unpaid: ApiPulseMoney | null;
  @Field(() => ApiPulseMoney, {
    nullable: true,
    description: 'المحصّل من أول الشهر',
  })
  collected: ApiPulseMoney | null;
  @Field(() => Int, {
    nullable: true,
    description: 'محاولات مستنّية تصحيح (٣٠ يوم)',
  })
  toGrade: number | null;
  @Field(() => Boolean, {
    description:
      'المنصّة شغّالة سنتر (قاعة أو سعر سنتر أو حصّة) — القسم بيظهر بيها حتى لو الأرقام أصفار',
  })
  center: boolean;
}

@ObjectType('ApiOverviewPulseResponse')
class ApiOverviewPulseResponse extends BaseResponse {
  @Field(() => ApiOverviewPulse) pulse: ApiOverviewPulse;
}

@Resolver()
export class OverviewPulseResolver {
  constructor(
    private readonly summarizePlatformStudentsService: SummarizePlatformStudentsService,
    private readonly findScopedStudentsService: FindScopedStudentsService,
    private readonly findClassSessionsService: FindClassSessionsService,
    private readonly findCenterStatsService: FindCenterStatsService,
    private readonly manageStudentCardsService: ManageStudentCardsService,
    private readonly findAtRiskStudentsService: FindAtRiskStudentsService,
    private readonly getLearningOverviewService: GetLearningOverviewService,
    private readonly tuitionCashService: TuitionCashService,
    private readonly tuitionFollowUpService: TuitionFollowUpService,
    private readonly tuitionReportService: TuitionReportService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @CourseScoped(
    'الطلاب والحضور والتصحيح مقيّدين جوّه خدماتهم، والحصص بـinScope هنا، والفلوس null للمقيّد',
  )
  @Query(() => ApiOverviewPulseResponse, {
    name: 'overviewPulse',
    description: 'كروت الرئيسية — كل جزء بصلاحية قسمه',
  })
  async overviewPulse(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser() user: { _id: unknown },
  ): Promise<ApiOverviewPulseResponse> {
    const id = String(platform._id);
    const key = `pulse:${id}:${String(user._id)}:${access.scope ? access.scope.courseIds.join(',') : 'all'}:${access.isOwner ? 'o' : access.actions.length}`;
    const pulse = await cachedFor(key, 30_000, () =>
      this.compute(platform, access, String(user._id)),
    );
    return { success: true, message: 'تم', pulse };
  }

  private async compute(
    platform: PlatformDocument,
    access: ResolvedPlatformAccess,
    userId: string,
  ): Promise<ApiOverviewPulse> {
    const id = String(platform._id);
    const scoped = Boolean(access.scope);
    const scopeKey = access.scope ? access.scope.courseIds.join(',') : 'all';
    const can = (action: PlatformAction) =>
      access.isOwner || access.actions.includes(action);
    const money = (action: PlatformAction) => !scoped && can(action);
    const now = new Date();
    const day = cairoDay(now);
    const todayFrom = startOfCairoDay(day);
    const todayTo = endOfCairoDay(day);
    const keys = pastDayKeys(14, now);
    const week = keys.slice(0, 7).reverse();
    const previousWeek = keys.slice(7).reverse();
    const currency =
      money(PlatformAction.PLATFORM_TUITION_COLLECT) ||
      money(PlatformAction.PLATFORM_TUITION_MANAGE)
        ? await this.resolvePlatformCurrencyService.execute(platform)
        : null;

    const [
      center,
      students,
      atRisk,
      sessions,
      weekStats,
      previousStats,
      learning,
      drawer,
      unpaid,
      collected,
    ] = await Promise.all([
      cachedFor(`center:${id}`, 60_000, () =>
        this.manageStudentCardsService.usesCenter(id),
      ),
      can(PlatformAction.PLATFORM_STUDENTS_READ)
        ? this.findScopedStudentsService
            .ids(id)
            .then((only) =>
              this.summarizePlatformStudentsService.execute(id, only),
            )
        : null,
      can(PlatformAction.PLATFORM_STUDENTS_READ) && !scoped
        ? cachedFor(`atrisk:${id}`, 60_000, () =>
            this.findAtRiskStudentsService
              .execute(id, { limit: 1 })
              .then((result) => result.summary),
          )
        : null,
      can(PlatformAction.PLATFORM_SCHEDULE_READ)
        ? this.findClassSessionsService.forPlatform(id, todayFrom, todayTo)
        : null,
      can(PlatformAction.PLATFORM_ATTENDANCE_READ)
        ? this.findCenterStatsService.execute(
            id,
            startOfCairoDay(week[0]),
            todayTo,
            week,
            now,
          )
        : null,
      can(PlatformAction.PLATFORM_ATTENDANCE_READ)
        ? this.findCenterStatsService.execute(
            id,
            startOfCairoDay(previousWeek[0]),
            endOfCairoDay(previousWeek[6]),
            previousWeek,
            now,
          )
        : null,
      can(PlatformAction.PLATFORM_EXAMS_READ)
        ? cachedFor(`learning:${id}:${scopeKey}`, 60_000, () =>
            this.getLearningOverviewService.execute(
              id,
              AnalyticsPeriod.LAST_30_DAYS,
              now,
            ),
          )
        : null,
      money(PlatformAction.PLATFORM_TUITION_COLLECT)
        ? this.tuitionCashService.drawerTotal(id, userId)
        : null,
      money(PlatformAction.PLATFORM_TUITION_COLLECT)
        ? this.tuitionFollowUpService.unpaidTotals(id)
        : null,
      money(PlatformAction.PLATFORM_TUITION_MANAGE)
        ? this.tuitionReportService.monthPulse(id, now)
        : null,
    ]);

    const courseId = refId;
    const mine =
      sessions?.filter((session) =>
        inScope(access.scope, courseId(session.course)),
      ) ?? null;
    const active =
      mine?.filter(
        (session) => session.status !== ClassSessionStatus.CANCELLED,
      ) ?? null;
    const at = now.getTime();
    const endOf = (session: { startsAt: Date; durationMin: number }) =>
      session.startsAt.getTime() + session.durationMin * 60_000;
    const upcoming =
      active
        ?.filter((session) => session.startsAt.getTime() > at)
        .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()) ?? [];

    const attendanceOf = (stats: NonNullable<typeof weekStats>) => ({
      present: stats.attendance.present + stats.attendance.late,
      marked:
        stats.attendance.present +
        stats.attendance.late +
        stats.attendance.absent,
      rate: stats.attendance.rate,
    });
    const today =
      weekStats?.attendance.days[weekStats.attendance.days.length - 1];

    return {
      students: students
        ? {
            active: students.active,
            recent: students.recent,
            atRisk: atRisk?.total ?? null,
            atRiskHigh: atRisk?.high ?? null,
          }
        : null,
      sessions: active
        ? {
            total: active.length,
            done: active.filter((session) => endOf(session) <= at).length,
            live: active.filter(
              (session) =>
                session.startsAt.getTime() <= at && endOf(session) > at,
            ).length,
            upcoming: upcoming.length,
            next: upcoming[0]?.startsAt ?? null,
          }
        : null,
      attendanceToday:
        weekStats && today
          ? {
              present: Math.round((today.rate ?? 0) * today.marked),
              marked: today.marked,
              rate: today.rate,
              previousRate: null,
            }
          : null,
      attendanceWeek: weekStats
        ? {
            ...attendanceOf(weekStats),
            previousRate: previousStats?.attendance.rate ?? null,
          }
        : null,
      drawer: drawer
        ? {
            amountMinor: drawer.expectedMinor,
            currency: drawer.currency ?? currency,
            count: drawer.receipts,
            rate: null,
            change: null,
          }
        : null,
      unpaid: unpaid
        ? {
            amountMinor: unpaid.dueMinor,
            currency,
            count: unpaid.students,
            rate: null,
            change: null,
          }
        : null,
      collected: collected
        ? {
            amountMinor: collected.collectedMinor,
            currency,
            count: collected.receipts,
            rate: collected.rate,
            change: collected.change,
          }
        : null,
      toGrade: learning ? learning.totals.pending : null,
      center,
    };
  }
}
