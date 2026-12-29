import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformAccountNamesService, ManageStudentCardsService } from 'src/domains/accounts/platform-accounts/services';
import { IssuedStudentCard } from 'src/domains/accounts/platform-accounts/services/manage-student-cards.service';
import { CheckInAttendanceService } from 'src/domains/attendance/attendance/services';
import { EnsureStudentCodesService } from 'src/domains/exams/paper/services/ensure-student-codes.service';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services/resolve-platform-actions.service';
import { CurrentPlatform, CurrentPlatformAccess, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ApiScanStudentCardInput, ApiStudentCard, ApiStudentCardResponse, ApiStudentCardScanAttendance, ApiStudentCardScanResponse, ApiStudentCardsInput, ApiStudentCardsResponse } from './student-cards.models';
import { PlatformAccountStatus, PlatformAction, StudentCardAttendance } from '@academyos/enums';

const toApiCard = (card: IssuedStudentCard): ApiStudentCard => ({
  _id: card.accountId,
  name: card.name,
  code: card.code,
  groups: card.groups,
  version: card.version,
  token: card.token,
  svg: card.svg,
});

const attendanceOnly = (state: StudentCardAttendance): ApiStudentCardScanAttendance => ({
  state,
  rejection: null,
  session: null,
  title: null,
  courseTitle: null,
  startsAt: null,
  status: null,
  lateMinutes: 0,
  checkedInAt: null,
});

@Resolver()
export class StudentCardsResolver {
  constructor(
    private readonly manageStudentCardsService: ManageStudentCardsService,
    private readonly ensureStudentCodesService: EnsureStudentCodesService,
    private readonly findPlatformAccountNamesService: FindPlatformAccountNamesService,
    private readonly checkInAttendanceService: CheckInAttendanceService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ, PlatformAction.PLATFORM_TUITION_COLLECT)
  @Query(() => ApiStudentCardsResponse, { name: 'studentCards', description: 'بطاقات للطباعة — بيولّد رقم الطالب للي مالوش' })
  async studentCards(
    @Args('input', { type: () => ApiStudentCardsInput, nullable: true }) input: ApiStudentCardsInput | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiStudentCardsResponse> {
    const platformId = String(platform._id);
    const ids = await this.manageStudentCardsService.pick(platformId, { students: input?.students, group: input?.group });
    await this.ensureStudentCodesService.execute(platformId, ids);
    const cards = await this.manageStudentCardsService.issue(platformId, ids);
    const asked = input?.students?.length ? new Set(input.students).size : ids.length;
    return { success: true, message: 'تم تجهيز البطاقات', cards: cards.map(toApiCard), skipped: Math.max(0, asked - cards.length) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE, PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => ApiStudentCardResponse, { name: 'reissueStudentCard', description: 'بطاقة بديلة — القديمة بتبطل فورًا' })
  async reissueStudentCard(@Args('student', { type: () => ID }) student: string, @CurrentPlatform() platform: PlatformDocument): Promise<ApiStudentCardResponse> {
    const platformId = String(platform._id);
    await this.manageStudentCardsService.reissue(platformId, student);
    await this.ensureStudentCodesService.execute(platformId, [student]);
    const [card] = await this.manageStudentCardsService.issue(platformId, [student]);
    return { success: true, message: 'تم إصدار بطاقة بديلة، والبطاقة السابقة لم تعد صالحة', card: toApiCard(card) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT, PlatformAction.PLATFORM_ATTENDANCE_EDIT)
  @Mutation(() => ApiStudentCardScanResponse, { name: 'scanStudentCard', description: 'مسح بطاقة الطالب في الاستقبال — والحضور في حصّته الحالية' })
  async scanStudentCard(
    @Args('input') input: ApiScanStudentCardInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiStudentCardScanResponse> {
    const platformId = String(platform._id);
    const resolved = await this.manageStudentCardsService.resolve(platformId, String(input.card ?? ''));
    if ('error' in resolved) return { success: true, message: 'البطاقة غير صالحة', error: resolved.error, student: null, attendance: null };

    const names = await this.findPlatformAccountNamesService.execute(platformId, [resolved.accountId]);
    const student = { _id: resolved.accountId, name: names.get(resolved.accountId) ?? '—', code: resolved.code, status: resolved.status };
    const done = (attendance: ApiStudentCardScanAttendance): ApiStudentCardScanResponse => ({ success: true, message: 'تم مسح البطاقة', error: null, student, attendance });

    if (input.attend === false) return done(attendanceOnly(StudentCardAttendance.SKIPPED));
    if (!access.isOwner && !access.actions.includes(PlatformAction.PLATFORM_ATTENDANCE_EDIT)) return done(attendanceOnly(StudentCardAttendance.NOT_ALLOWED));
    if (resolved.status !== PlatformAccountStatus.ACTIVE) return done(attendanceOnly(StudentCardAttendance.SUSPENDED));

    const result = await this.checkInAttendanceService.byCard(platformId, resolved.accountId);
    if (!result) return done(attendanceOnly(StudentCardAttendance.NONE));
    const session = result.session as unknown as { _id: unknown; title?: string; startsAt?: Date; course?: { title?: string } | null } | null;
    return done({
      state: result.rejection ? StudentCardAttendance.REJECTED : result.already ? StudentCardAttendance.ALREADY : StudentCardAttendance.RECORDED,
      rejection: result.rejection,
      session: session ? String(session._id) : null,
      title: session?.title ?? null,
      courseTitle: session?.course?.title ?? null,
      startsAt: session?.startsAt ?? null,
      status: result.status,
      lateMinutes: result.lateMinutes,
      checkedInAt: result.checkedInAt,
    });
  }
}
