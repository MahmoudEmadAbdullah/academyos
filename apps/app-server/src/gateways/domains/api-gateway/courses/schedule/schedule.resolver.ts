import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  DeleteClassSessionService,
  FindClassSessionsService,
  SaveClassSessionService,
} from 'src/domains/courses/schedule/services';
import { ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { FindStudentExamsService } from 'src/domains/exams/attempts/services';
import { CheckInAttendanceService } from 'src/domains/attendance/attendance/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { CurrentPlatform, CurrentStudent, CurrentUser, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { ApiClassSession, ApiClassSessionSaveResponse, ApiClassSessionsResponse, ApiMyScheduleResponse, ApiSaveClassSessionInput, ApiScheduleItem } from './schedule.models';
import { ClassSessionStatus, PlatformAction, ScheduleItemKind } from '@academyos/enums';

type Ref = { _id: unknown; title?: string; slug?: string; name?: string; color?: string | null; instructors?: unknown[] } | null;

export function toApiClassSession(session: ClassSessionDocument): ApiClassSession {
  const course = session.course as unknown as Ref;
  const group = session.group as unknown as Ref;
  const instructor = ((session.instructor as unknown as Ref)?.name ? session.instructor : course?.instructors?.[0]) as unknown as Ref;
  return {
    _id: String(session._id),
    title: session.title,
    notes: session.notes ?? '',
    course: course?.title ? { _id: String(course._id), name: course.title, extra: course.slug ?? null } : null,
    group: group?.name ? { _id: String(group._id), name: group.name, extra: group.color ?? null } : null,
    instructor: instructor?.name ? { _id: String(instructor._id), name: instructor.name, extra: null } : null,
    startsAt: session.startsAt,
    durationMin: session.durationMin,
    mode: session.mode,
    url: session.url,
    meetingProvider: session.meeting?.provider ?? null,
    place: session.place,
    repeating: Boolean(session.series),
    remind: session.remind,
    remindedAt: session.remindedAt,
    status: session.status ?? ClassSessionStatus.SCHEDULED,
    cancelReason: session.cancelReason ?? null,
    template: session.template ? String(session.template) : null,
    exception: Boolean(session.exception),
    rescheduledFrom: session.rescheduledFrom ? String(session.rescheduledFrom) : null,
    room: session.room ? String(session.room) : null,
  };
}

@Resolver()
export class ScheduleResolver {
  constructor(
    private readonly saveClassSessionService: SaveClassSessionService,
    private readonly deleteClassSessionService: DeleteClassSessionService,
    private readonly findClassSessionsService: FindClassSessionsService,
    private readonly findStudentExamsService: FindStudentExamsService,
    private readonly checkInAttendanceService: CheckInAttendanceService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_READ)
  @CourseScoped('التقييد ضمني في خدمات الجدول (currentStaffScope): القايمة بكورساته، والحصّة لازم كورس في نطاقه')
  @Query(() => ApiClassSessionsResponse, { name: 'classSessions', description: 'حصص المنصّة في مدى زمني' })
  async classSessions(
    @Args('from', { type: () => Date }) from: Date,
    @Args('to', { type: () => Date }) to: Date,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiClassSessionsResponse> {
    const rows = await this.findClassSessionsService.forPlatform(String(platform._id), from, to);
    return { success: true, message: 'تم جلب الحصص', sessions: rows.map(toApiClassSession) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_WRITE)
  @CourseScoped('التقييد ضمني في خدمات الجدول (currentStaffScope): القايمة بكورساته، والحصّة لازم كورس في نطاقه')
  @Mutation(() => ApiClassSessionSaveResponse, { name: 'saveClassSession', description: 'إضافة حصّة (بتكرارها) أو تعديل حصّة' })
  async saveClassSession(
    @Args('input') input: ApiSaveClassSessionInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser() user: { _id: unknown },
  ): Promise<ApiClassSessionSaveResponse> {
    const fields = {
      title: input.title,
      notes: input.notes ?? null,
      course: input.course ?? null,
      group: input.group ?? null,
      startsAt: input.startsAt,
      durationMin: input.durationMin,
      mode: input.mode,
      url: input.url ?? null,
      place: input.place ?? null,
      room: input.room ?? null,
      remind: input.remind ?? true,
      meetingProvider: input.meetingProvider ?? null,
    };
    if (input.id) {
      await this.saveClassSessionService.update(String(platform._id), input.id, fields);
      return { success: true, message: 'تم حفظ الحصّة', count: 1 };
    }
    const rows = await this.saveClassSessionService.create(String(platform._id), String(user._id), fields, input.repeatWeeks ?? 1);
    return { success: true, message: rows.length > 1 ? `تمت إضافة ${rows.length} حصّة` : 'تمت إضافة الحصّة', count: rows.length };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_WRITE)
  @CourseScoped('التقييد ضمني في خدمات الجدول (currentStaffScope): القايمة بكورساته، والحصّة لازم كورس في نطاقه')
  @Mutation(() => ApiClassSessionSaveResponse, { name: 'deleteClassSession', description: 'حذف حصّة — أو هي واللي بعدها من نفس التكرار' })
  async deleteClassSession(
    @Args('id', { type: () => ID }) id: string,
    @Args('following', { type: () => Boolean, nullable: true }) following: boolean | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiClassSessionSaveResponse> {
    const count = await this.deleteClassSessionService.execute(String(platform._id), id, Boolean(following));
    return { success: true, message: 'تم حذف الحصّة', count };
  }

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiMyScheduleResponse, { name: 'mySchedule', description: 'جدول الطالب — حصصه وامتحاناته في مدى زمني' })
  async mySchedule(
    @Args('host') _host: string,
    @Args('from', { type: () => Date }) from: Date,
    @Args('to', { type: () => Date }) to: Date,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiMyScheduleResponse> {
    const [sessions, exams] = await Promise.all([
      this.findClassSessionsService.forStudent(student.platform, student.platformAccount, from, to),
      this.findStudentExamsService.execute(student.platform, student.platformAccount, null),
    ]);

    const attendance = await this.checkInAttendanceService.mine(student.platform, student.platformAccount, sessions.map((row) => String(row._id)));
    const items: ApiScheduleItem[] = sessions.map((session) => {
      const course = session.course as unknown as Ref;
      return {
        kind: ScheduleItemKind.SESSION,
        id: String(session._id),
        title: session.title,
        startsAt: session.startsAt,
        endsAt: new Date(session.startsAt.getTime() + session.durationMin * 60_000),
        courseTitle: course?.title ?? null,
        instructorName: (session.instructor as unknown as Ref)?.name ?? null,
        mode: session.mode,
        url: session.status === ClassSessionStatus.CANCELLED ? null : session.url,
        meetingProvider: session.meeting?.provider ?? null,
        place: session.place,
        notes: session.notes || null,
        cancelled: session.status === ClassSessionStatus.CANCELLED,
        cancelReason: session.status === ClassSessionStatus.CANCELLED ? (session.cancelReason ?? null) : null,
        attendance: attendance.get(String(session._id)) ?? null,
      };
    });

    for (const { exam } of exams) {
      const startsAt = exam.opensAt ?? exam.closesAt;
      if (!startsAt) continue;
      const endsAt = exam.closesAt ?? null;
      const inRange = startsAt < to && (endsAt ?? startsAt) >= from;
      if (!inRange) continue;
      items.push({
        kind: ScheduleItemKind.EXAM,
        id: String(exam._id),
        title: exam.title,
        startsAt,
        endsAt,
        courseTitle: null,
        instructorName: null,
        mode: null,
        url: null,
        meetingProvider: null,
        place: null,
        notes: null,
        cancelled: false,
        cancelReason: null,
        attendance: null,
      });
    }

    items.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    return { success: true, message: 'تم جلب الجدول', items, now: new Date() };
  }
}
