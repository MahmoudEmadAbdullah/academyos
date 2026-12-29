import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FindScopedStudentsService, FindStudentRosterService } from 'src/domains/courses/access/services';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services/resolve-platform-currency.service';
import { EnsureStudentCodesService } from 'src/domains/exams/paper/services/ensure-student-codes.service';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services/resolve-platform-actions.service';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { EnsureTuitionChargesService } from 'src/domains/tuition/tuition/services';
import { CourseScoped, CurrentPlatform, CurrentPlatformAccess, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ApiSaveStudentNoteInput, ApiStudentNoteResponse, ApiStudentRosterInput, ApiStudentRosterResponse } from './student-roster.models';
import { PlatformAction } from '@academyos/enums';

const can = (access: ResolvedPlatformAccess, ...actions: PlatformAction[]) => access.isOwner || actions.some((action) => access.actions.includes(action));

@Resolver()
export class StudentRosterResolver {
  constructor(
    private readonly findStudentRosterService: FindStudentRosterService,
    private readonly findScopedStudentsService: FindScopedStudentsService,
    private readonly ensureStudentCodesService: EnsureStudentCodesService,
    private readonly ensureTuitionChargesService: EnsureTuitionChargesService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @CourseScoped('القايمة بـFindScopedStudentsService.ids — طلاب كورساته بس، ومن غير الرسوم')
  @Query(() => ApiStudentRosterResponse, { name: 'studentRoster', description: 'كشف بيانات الطلاب وأولياء أمورهم' })
  async studentRoster(
    @Args('input', { type: () => ApiStudentRosterInput, nullable: true }) input: ApiStudentRosterInput | null,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiStudentRosterResponse> {
    const platformId = String(platform._id);
    const withAttendance = can(access, PlatformAction.PLATFORM_ATTENDANCE_READ);
    const withFees = !access.scope && can(access, PlatformAction.PLATFORM_TUITION_COLLECT, PlatformAction.PLATFORM_TUITION_MANAGE);
    const currency = withFees ? await this.resolvePlatformCurrencyService.execute(platform) : null;
    if (withFees && currency) await this.ensureTuitionChargesService.forMonths(platformId, currency, EnsureTuitionChargesService.recentMonths());

    const roster = await this.findStudentRosterService.execute(platformId, {
      group: input?.group ?? null,
      course: input?.course ?? null,
      instructor: input?.instructor ?? null,
      status: input?.status ?? null,
      only: await this.findScopedStudentsService.ids(platformId),
      attendance: withAttendance,
      fees: withFees,
    });
    const missing = roster.rows.filter((row) => !row.code).map((row) => row.id);
    if (missing.length) {
      const codes = await this.ensureStudentCodesService.execute(platformId, missing);
      for (const row of roster.rows) if (!row.code) row.code = codes.get(row.id) ?? null;
    }
    return { success: true, message: 'تم جلب الكشف', students: roster.rows, truncated: roster.truncated, courses: roster.courses, groups: roster.groups, instructors: roster.instructors, withAttendance, withFees, currency };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @CourseScoped('FindScopedStudentsService.assert — ملاحظة على طالب من طلابه')
  @Mutation(() => ApiStudentNoteResponse, { name: 'saveStudentNote', description: 'ملاحظة الإدارة على الطالب — الطالب لا يراها' })
  async saveStudentNote(@Args('input') input: ApiSaveStudentNoteInput, @CurrentPlatform() platform: PlatformDocument): Promise<ApiStudentNoteResponse> {
    await this.findScopedStudentsService.assert(String(platform._id), input.student);
    const note = await this.findStudentRosterService.saveNote(String(platform._id), input.student, input.note ?? null);
    return { success: true, message: 'تم حفظ الملاحظة', note };
  }
}
