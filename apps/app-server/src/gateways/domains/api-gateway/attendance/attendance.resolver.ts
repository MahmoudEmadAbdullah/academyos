import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  FindAttendanceDeskService,
  FindAttendanceSheetService,
  CheckInAttendanceService,
  CheckInResult,
  FindAttendanceOverviewService,
  FindSessionAttendanceService,
  IssueAttendanceCodeService,
  SetAttendanceService,
} from 'src/domains/attendance/attendance/services';
import type { AttendanceDeskRow } from 'src/domains/attendance/attendance/services';
import { cairoDay } from 'src/shared/utils/cairo-day.util';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services/resolve-platform-currency.service';
import type { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services';
import { TuitionFollowUpService } from 'src/domains/tuition/tuition/services';
import type { TuitionFlag } from 'src/domains/tuition/tuition/services';
import { cairoMonth } from 'src/domains/tuition/tuition/utils/tuition.util';
import { CurrentPlatformAccess } from 'src/gateways/shared/decorators/current-platform.decorator';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { CourseScoped, CurrentPlatform, CurrentStudent, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { toApiClassSession } from '../courses/schedule/schedule.resolver';
import {
  ApiAttendanceDeskResponse,
  ApiAttendanceSheetInput,
  ApiAttendanceSheetResponse,
  ApiAttendanceCodeResponse,
  ApiAttendanceOverviewResponse,
  ApiSessionAttendanceResponse,
  ApiSetAttendanceResponse,
  ApiStudentAttendance,
  ApiStudentAttendanceResponse,
} from './attendance.models';
import { AttendanceStatus, PlatformAction } from '@academyos/enums';

const POPULATE = [
  { path: 'course', select: 'title slug' },
  { path: 'group', select: 'name color' },
];

@Resolver()
export class AttendanceResolver {
  constructor(
    private readonly issueAttendanceCodeService: IssueAttendanceCodeService,
    private readonly findSessionAttendanceService: FindSessionAttendanceService,
    private readonly setAttendanceService: SetAttendanceService,
    private readonly findAttendanceOverviewService: FindAttendanceOverviewService,
    private readonly checkInAttendanceService: CheckInAttendanceService,
    private readonly findAttendanceDeskService: FindAttendanceDeskService,
    private readonly findAttendanceSheetService: FindAttendanceSheetService,
    private readonly tuitionFollowUpService: TuitionFollowUpService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ATTENDANCE_READ)
  @CourseScoped('الحصّة من SaveClassSessionService.find — مقيّدة بنطاق المدرّس (currentStaffScope)')
  @Query(() => ApiSessionAttendanceResponse, { name: 'sessionAttendance', description: 'كشف حضور حصّة' })
  async sessionAttendance(
    @Args('session', { type: () => ID }) sessionId: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiSessionAttendanceResponse> {
    const result = await this.findSessionAttendanceService.execute(String(platform._id), sessionId);
    const canSeeFees =
      !access.scope &&
      (access.isOwner || access.actions.includes(PlatformAction.PLATFORM_TUITION_COLLECT) || access.actions.includes(PlatformAction.PLATFORM_TUITION_MANAGE));
    const course = result.session.course ? String((result.session.course as unknown as { _id?: unknown })._id ?? result.session.course) : null;
    let currency: string | null = null;
    let flags = new Map<string, TuitionFlag>();
    if (canSeeFees && course) {
      currency = await this.resolvePlatformCurrencyService.execute(platform);
      flags = await this.tuitionFollowUpService.flags(String(platform._id), currency, course, result.rows.map((row) => String(row.student)), cairoMonth(result.session.startsAt));
    }
    await result.session.populate(POPULATE);
    return {
      success: true,
      message: 'تم جلب الكشف',
      ...result,
      rows: result.rows.map((row) => ({ ...row, tuition: flags.get(String(row.student)) ?? null })),
      tuitionCurrency: canSeeFees ? currency : null,
      session: toApiClassSession(result.session),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ATTENDANCE_EDIT)
  @CourseScoped('الحصّة من SaveClassSessionService.find — مقيّدة بنطاق المدرّس (currentStaffScope)')
  @Query(() => ApiAttendanceCodeResponse, {
    name: 'attendanceCode',
    description: 'كود الحضور الحالي للشاشة — أول طلب بيعلّم الحصّة «الحضور اتاخد فيها»',
  })
  async attendanceCode(
    @Args('session', { type: () => ID }) sessionId: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiAttendanceCodeResponse> {
    const issued = await this.issueAttendanceCodeService.execute(platform, sessionId);
    return { success: true, message: 'تم إنشاء الكود', ...issued };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ATTENDANCE_EDIT)
  @CourseScoped('الحصّة من SaveClassSessionService.find — مقيّدة بنطاق المدرّس (currentStaffScope)')
  @Mutation(() => ApiSetAttendanceResponse, { name: 'setAttendance', description: 'تعديل يدوي بسبب — بيتسجّل بالقيمة القديمة والجديدة' })
  async setAttendance(
    @Args('session', { type: () => ID }) sessionId: string,
    @Args('students', { type: () => [ID] }) students: string[],
    @Args('status', { type: () => AttendanceStatus }) status: AttendanceStatus,
    @Args('reason', { type: () => String, nullable: true }) reason: string | null,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser() user: { _id: unknown },
  ): Promise<ApiSetAttendanceResponse> {
    const count = await this.setAttendanceService.execute({
      platformId: String(platform._id),
      sessionId,
      students,
      status,
      reason: reason ?? '',
      by: String(user._id),
    });
    return { success: true, message: 'تم تعديل الحضور', count };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ATTENDANCE_READ)
  @CourseScoped('الحصص بـcourseFilter والطلاب بـFindScopedStudentsService في FindAttendanceSheetService')
  @Query(() => ApiAttendanceSheetResponse, { name: 'attendanceSheet', description: '«كشوف الحضور»: طلاب × حصص لفترة (كورس · مجموعة · طالب) — للعرض والطباعة' })
  async attendanceSheet(@Args('input') input: ApiAttendanceSheetInput, @CurrentPlatform() platform: PlatformDocument): Promise<ApiAttendanceSheetResponse> {
    const sheet = await this.findAttendanceSheetService.execute(String(platform._id), input);
    const ref = (value: unknown) => value as { _id?: unknown; title?: string; name?: string } | null;
    return {
      success: true,
      message: 'تم جلب الكشف',
      truncated: sheet.truncated,
      sessions: sheet.sessions.map((row) => ({
        instructorName: toApiClassSession(row).instructor?.name ?? null,
        _id: String(row._id),
        title: row.title,
        startsAt: row.startsAt,
        durationMin: row.durationMin,
        course: row.course ? String(ref(row.course)?._id ?? row.course) : null,
        courseTitle: ref(row.course)?.title ?? null,
        group: row.group ? String(ref(row.group)?._id ?? row.group) : null,
        groupName: ref(row.group)?.name ?? null,
        closed: Boolean(row.attendanceClosedAt),
      })),
      students: sheet.students.map(({ summary, ...student }) => ({ ...student, ...summary, cells: student.cells.map((cell) => ({ ...cell, state: String(cell.state) })) })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ATTENDANCE_READ)
  @CourseScoped('الحصص بـcourseFilter(currentStaffScope()) في FindAttendanceDeskService')
  @Query(() => ApiAttendanceDeskResponse, {
    name: 'attendanceDesk',
    description: 'صفحة «تسجيل الحضور»: حصص يوم (`day` بتوقيت القاهرة، الغايب = النهارده) بمرحلتها وحضورها، واللي فاتت من غير حضور',
  })
  async attendanceDesk(
    @Args('day', { type: () => String, nullable: true }) day: string | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiAttendanceDeskResponse> {
    const result = await this.findAttendanceDeskService.execute(platform, day ?? cairoDay(new Date()));
    const present = (row: AttendanceDeskRow) => ({ ...row, session: toApiClassSession(row.session) });
    return { success: true, message: 'تم جلب الحصص', day: result.day, enabled: result.enabled, sessions: result.sessions.map(present), missing: result.missing.map(present) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ATTENDANCE_READ)
  @CourseScoped('الحصص بـcourseFilter(currentStaffScope()) في FindAttendanceOverviewService')
  @Query(() => ApiAttendanceOverviewResponse, { name: 'attendanceOverview', description: 'الحصص اللي اتاخد فيها حضور في فترة بعدّاداتها' })
  async attendanceOverview(
    @Args('from', { type: () => Date }) from: Date,
    @Args('to', { type: () => Date }) to: Date,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiAttendanceOverviewResponse> {
    const rows = await this.findAttendanceOverviewService.execute(String(platform._id), from, to);
    return { success: true, message: 'تم جلب الحضور', rows: rows.map((row) => ({ ...row, session: toApiClassSession(row.session) })) };
  }

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiStudentAttendanceResponse, { name: 'attendancePreview', description: 'صفحة الكود قبل التأكيد — من غير كتابة' })
  async attendancePreview(
    @Args('host') _host: string,
    @Args('code') code: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiStudentAttendanceResponse> {
    const result = await this.checkInAttendanceService.preview(student.platform, student.platformAccount, code);
    return { success: true, message: 'تم', attendance: toStudentAttendance(result) };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiStudentAttendanceResponse, { name: 'checkInAttendance', description: 'تأكيد الحضور بكود الشاشة' })
  async checkInAttendance(
    @Args('host') _host: string,
    @Args('code') code: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiStudentAttendanceResponse> {
    const result = await this.checkInAttendanceService.byCode(student.platform, student.platformAccount, code);
    return { success: !result.rejection, message: result.rejection ? 'لم يُسجَّل الحضور' : 'تم تسجيل الحضور', attendance: toStudentAttendance(result) };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiStudentAttendanceResponse, { name: 'checkInOnlineSession', description: 'زرار «حضور» في حصّة أونلاين' })
  async checkInOnlineSession(
    @Args('host') _host: string,
    @Args('session', { type: () => ID }) sessionId: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiStudentAttendanceResponse> {
    const result = await this.checkInAttendanceService.online(student.platform, student.platformAccount, sessionId);
    return { success: !result.rejection, message: result.rejection ? 'لم يُسجَّل الحضور' : 'تم تسجيل الحضور', attendance: toStudentAttendance(result) };
  }
}

function toStudentAttendance(result: CheckInResult): ApiStudentAttendance {
  const session = result.session;
  const course = session?.course as unknown as { title?: string } | null;
  return {
    session: session ? String(session._id) : null,
    title: session?.title ?? null,
    courseTitle: course?.title ?? null,
    startsAt: session?.startsAt ?? null,
    durationMin: session?.durationMin ?? null,
    place: session?.place ?? null,
    status: result.status,
    lateMinutes: result.lateMinutes,
    checkedInAt: result.checkedInAt,
    already: result.already,
    rejection: result.rejection,
  };
}
