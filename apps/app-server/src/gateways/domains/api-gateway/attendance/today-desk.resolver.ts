import { UseGuards } from '@nestjs/common';
import { Field, ID, Int, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { FindAttendanceOverviewService } from 'src/domains/attendance/attendance/services';
import { FindClassSessionsService } from 'src/domains/courses/schedule/services';
import { GetLearningOverviewService } from 'src/domains/exams/exams/services';
import { ManageGuardianLinksService } from 'src/domains/guardians/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services';
import {
  cairoDay,
  endOfCairoDay,
  startOfCairoDay,
} from 'src/shared/utils/cairo-day.util';
import {
  CourseScoped,
  CurrentPlatform,
  CurrentPlatformAccess,
} from 'src/gateways/shared/decorators';
import { inScope } from 'src/shared/utils/staff-scope.util';
import { cachedFor } from 'src/shared/utils/ttl-cache.util';
import { refId } from 'src/shared/utils/ref-id.util';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AnalyticsPeriod, ClassSessionStatus, PlatformAction } from '@academyos/enums';

@ObjectType('ApiTodaySession')
export class ApiTodaySession {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => Date) startsAt: Date;
  @Field(() => Int) durationMin: number;
  @Field(() => String, { nullable: true }) place: string | null;
  @Field(() => Boolean) online: boolean;
  @Field(() => Boolean) cancelled: boolean;
  @Field(() => String, { description: 'none (لم يُسجَّل) · open · closed' })
  attendance: 'none' | 'open' | 'closed';
  @Field(() => Int) present: number;
  @Field(() => Int) absent: number;
}

@ObjectType('ApiTodayTasks', {
  description: 'كل رقم `null` لو العضو مالوش صلاحية قسمه',
})
export class ApiTodayTasks {
  @Field(() => Int, {
    nullable: true,
    description: 'حصص خلصت النهارده من غير تسجيل حضور',
  })
  attendanceMissing: number | null;
  @Field(() => Int, {
    nullable: true,
    description: 'محاولات مستنّية تصحيح (آخر ٣٠ يوم)',
  })
  toGrade: number | null;
  @Field(() => Int, {
    nullable: true,
    description: 'امتحانات اتقفلت واتصحّحت ونتايجها لسه ماتعلنتش',
  })
  resultsReady: number | null;
  @Field(() => Int, { nullable: true, description: 'طلبات ربط أولياء أمور' })
  guardianRequests: number | null;
}

@ObjectType('ApiTodayDeskResponse')
export class ApiTodayDeskResponse extends BaseResponse {
  @Field(() => [ApiTodaySession], {
    nullable: true,
    description: '`null` من غير صلاحية الجدول',
  })
  sessions: ApiTodaySession[] | null;
  @Field(() => ApiTodayTasks) tasks: ApiTodayTasks;
}

@Resolver()
export class TodayDeskResolver {
  constructor(
    private readonly findClassSessionsService: FindClassSessionsService,
    private readonly findAttendanceOverviewService: FindAttendanceOverviewService,
    private readonly getLearningOverviewService: GetLearningOverviewService,
    private readonly manageGuardianLinksService: ManageGuardianLinksService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @CourseScoped(
    'الحصص بـinScope هنا، والحضور والتصحيح بـcourseFilter في خدماتهم، وطلبات الربط null للمقيّد',
  )
  @Query(() => ApiTodayDeskResponse, {
    name: 'todayDesk',
    description: 'حصص اليوم والشغل المستنّي — كل جزء بصلاحية قسمه',
  })
  async todayDesk(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiTodayDeskResponse> {
    const id = String(platform._id);
    const can = (action: PlatformAction) =>
      access.isOwner || access.actions.includes(action);
    const now = new Date();
    const day = cairoDay(now);
    const from = startOfCairoDay(day);
    const to = endOfCairoDay(day);

    const [sessions, taken, learning, guardianRequests] = await Promise.all([
      can(PlatformAction.PLATFORM_SCHEDULE_READ)
        ? this.findClassSessionsService
            .forPlatform(id, from, to)
            .then((rows) =>
              rows.filter((session) =>
                inScope(access.scope, refId(session.course)),
              ),
            )
        : Promise.resolve(null),
      can(PlatformAction.PLATFORM_ATTENDANCE_READ)
        ? this.findAttendanceOverviewService.execute(id, from, to)
        : Promise.resolve(null),
      can(PlatformAction.PLATFORM_EXAMS_READ)
        ? cachedFor(
            `learning:${id}:${access.scope ? access.scope.courseIds.join(',') : 'all'}`,
            60_000,
            () =>
              this.getLearningOverviewService.execute(
                id,
                AnalyticsPeriod.LAST_30_DAYS,
                now,
              ),
          )
        : Promise.resolve(null),
      !access.scope && can(PlatformAction.PLATFORM_GUARDIAN_LINKS)
        ? this.manageGuardianLinksService.pendingCount(id)
        : Promise.resolve(null),
    ]);
    const takenOf = new Map(
      (taken ?? []).map((row) => [String(row.session._id), row]),
    );
    const rows: ApiTodaySession[] | null = sessions
      ? sessions
          .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
          .map((session) => {
            const row = takenOf.get(String(session._id));
            return {
              _id: String(session._id),
              title: session.title,
              startsAt: session.startsAt,
              durationMin: session.durationMin,
              place: session.place ?? null,
              online: Boolean(session.url),
              cancelled: session.status === ClassSessionStatus.CANCELLED,
              attendance: row ? (row.closed ? 'closed' : 'open') : 'none',
              present: row ? row.present + row.late : 0,
              absent: row?.absent ?? 0,
            };
          })
      : null;
    const attendanceMissing =
      sessions && taken
        ? sessions.filter(
            (session) =>
              session.status !== ClassSessionStatus.CANCELLED &&
              (session.course || session.group) &&
              session.startsAt.getTime() + session.durationMin * 60_000 <=
                now.getTime() &&
              !takenOf.has(String(session._id)),
          ).length
        : null;

    return {
      success: true,
      message: 'تم',
      sessions: rows,
      tasks: {
        attendanceMissing,
        toGrade: learning ? learning.totals.pending : null,
        resultsReady: learning ? learning.totals.readyUnreleased : null,
        guardianRequests,
      },
    };
  }
}
