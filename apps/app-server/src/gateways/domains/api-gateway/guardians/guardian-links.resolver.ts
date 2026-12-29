import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Response } from 'express';
import { CompleteGuardianAuthService, RefreshAccountSessionService, StartAccountAuthService } from 'src/domains/accounts/account-auth/services';
import { FindPlatformAccountNamesService } from 'src/domains/accounts/platform-accounts/services/find-platform-account-names.service';
import { FindStudentAttendanceService } from 'src/domains/attendance/attendance/services';
import { FindStudentLessonsService } from 'src/domains/courses/progress/services';
import { FindClassSessionsService } from 'src/domains/courses/schedule/services';
import { cairoDateTime } from 'src/domains/courses/schedule/utils/schedule-plan.util';
import { FindStudentExamsService } from 'src/domains/exams/attempts/services';
import { canSeeResult, examClosed } from 'src/domains/exams/exams/utils/result-visibility.util';
import { GuardianLinkRow, ManageGuardianLinksService } from 'src/domains/guardians/services';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { AuthContext } from 'src/domains/users/auth/dto/auth-context.dto';
import { RefreshCookieService } from 'src/domains/users/auth/sessions/services';
import { GatewayContext, GuardianContext } from 'src/gateways/shared/context/gateway-context';
import { AuthCtx, CurrentGuardian, CurrentPlatform, CurrentUser, GqlCtx, GqlRes, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { GuardianAuthGuard, guardiansDisabled } from 'src/gateways/shared/guards/guardian-auth.guard';
import { centerFeatureOn } from 'src/shared/utils/center-features.util';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { TokenTransportService } from '../users/auth/services/token-transport.service';
import { ApiCompleteStudentAuthInput, ApiStartStudentAuthInput } from '../accounts/account-auth/inputs/account-auth.input';
import { ApiStudentAuthStartResponse, ApiStudentTokensResponse } from '../accounts/account-auth/models/account.model';
import {
  ApiAddGuardianLinkInput,
  ApiGuardianAssessment,
  ApiGuardianChildResponse,
  ApiGuardianHomeResponse,
  ApiGuardianLink,
  ApiGuardianLinksResponse,
  ApiRequestGuardianLinkInput,
} from './guardian-links.models';
import {
  AttemptStatus,
  CenterFeature,
  ClassSessionMode,
  ClassSessionStatus,
  ExamKind,
  ExamStatus,
  GuardianLinkStatus,
  PlatformAction,
} from '@academyos/enums';

const toApiLink = ({ link, studentName, studentCode, matchesContact }: GuardianLinkRow): ApiGuardianLink => ({
  _id: String(link._id),
  student: String(link.student),
  studentName,
  studentCode,
  email: link.email,
  name: link.name,
  phone: link.phone,
  status: link.status,
  source: link.source,
  claimed: Boolean(link.account),
  matchesContact,
  reason: link.reason,
  decidedAt: link.decidedAt,
  createdAt: link.createdAt ?? new Date(),
});

@Resolver()
export class GuardianLinksResolver {
  constructor(
    private readonly manageGuardianLinksService: ManageGuardianLinksService,
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly startAccountAuthService: StartAccountAuthService,
    private readonly completeGuardianAuthService: CompleteGuardianAuthService,
    private readonly refreshAccountSessionService: RefreshAccountSessionService,
    private readonly refreshCookie: RefreshCookieService,
    private readonly tokenTransport: TokenTransportService,
    private readonly findPlatformAccountNamesService: FindPlatformAccountNamesService,
    private readonly findStudentLessonsService: FindStudentLessonsService,
    private readonly findStudentAttendanceService: FindStudentAttendanceService,
    private readonly findStudentExamsService: FindStudentExamsService,
    private readonly findClassSessionsService: FindClassSessionsService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @Query(() => ApiGuardianLinksResponse, { name: 'guardianLinks', description: 'روابط أولياء الأمور — كلها أو بحالة أو لطالب' })
  async guardianLinks(
    @Args('status', { type: () => GuardianLinkStatus, nullable: true }) status: GuardianLinkStatus | null,
    @Args('student', { type: () => ID, nullable: true }) student: string | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiGuardianLinksResponse> {
    const platformId = String(platform._id);
    const [rows, pending] = await Promise.all([
      this.manageGuardianLinksService.list(platformId, { status, student }),
      this.manageGuardianLinksService.pendingCount(platformId),
    ]);
    return { success: true, message: 'تم', links: rows.map(toApiLink), pending };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_GUARDIAN_LINKS)
  @Mutation(() => BaseResponse, { name: 'addGuardianLink', description: 'ربط وليّ أمر بطالب ببريده — معتمد فورًا' })
  async addGuardianLink(
    @Args('input') input: ApiAddGuardianLinkInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<BaseResponse> {
    await this.manageGuardianLinksService.add(String(platform._id), input.student, input, userId);
    return { success: true, message: 'تم ربط وليّ الأمر، ويمكنه الدخول من صفحة أولياء الأمور في موقع المنصّة ببريده' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_GUARDIAN_LINKS)
  @Mutation(() => BaseResponse, { name: 'decideGuardianLink', description: 'اعتماد طلب ربط أو رفضه بسبب' })
  async decideGuardianLink(
    @Args('link', { type: () => ID }) link: string,
    @Args('approve', { type: () => Boolean }) approve: boolean,
    @Args('reason', { type: () => String, nullable: true }) reason: string | null,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<BaseResponse> {
    await this.manageGuardianLinksService.decide(String(platform._id), link, approve, reason, userId);
    return { success: true, message: approve ? 'تم اعتماد الربط' : 'تم رفض الطلب' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_GUARDIAN_LINKS)
  @Mutation(() => BaseResponse, { name: 'revokeGuardianLink', description: 'سحب ربط وليّ أمر — الوصول يقف فورًا' })
  async revokeGuardianLink(
    @Args('link', { type: () => ID }) link: string,
    @Args('reason') reason: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<BaseResponse> {
    await this.manageGuardianLinksService.revoke(String(platform._id), link, reason, userId);
    return { success: true, message: 'تم سحب الربط' };
  }

  @Mutation(() => ApiStudentAuthStartResponse, { name: 'startGuardianAuth', description: 'رمز دخول وليّ الأمر على بريده — نفس الردّ للكل' })
  async startGuardianAuth(@Args('input') input: ApiStartStudentAuthInput): Promise<ApiStudentAuthStartResponse> {
    const platform = await this.resolvePlatformByHostService.execute(input.host);
    if (!centerFeatureOn(platform, CenterFeature.GUARDIANS)) throw guardiansDisabled();
    const { otpId, resent } = await this.startAccountAuthService.execute(platform, input.email);
    return { success: true, message: resent ? 'أعدنا إرسال الرمز' : 'أرسلنا رمزًا إلى بريدك', otpId, resent };
  }

  @Mutation(() => ApiStudentTokensResponse, { name: 'completeGuardianAuth', description: 'دخول وليّ الأمر — من غير تسجيل في المنصّة' })
  async completeGuardianAuth(
    @Args('input') input: ApiCompleteStudentAuthInput,
    @AuthCtx() auth: AuthContext,
    @GqlRes() res: Response,
  ): Promise<ApiStudentTokensResponse> {
    const platform = await this.resolvePlatformByHostService.execute(input.host);
    if (!centerFeatureOn(platform, CenterFeature.GUARDIANS)) throw guardiansDisabled();
    const { tokens } = await this.completeGuardianAuthService.execute({
      platform,
      otpId: input.otpId,
      code: input.code,
      context: input.context ?? { deviceId: 'web' },
      auth,
    });
    return { success: true, message: 'أهلًا بك', tokens: this.tokenTransport.deliver(tokens, res) };
  }

  @Mutation(() => ApiStudentTokensResponse, { name: 'refreshGuardianSession', description: 'تجديد توكن وليّ الأمر' })
  async refreshGuardianSession(
    @Args('refreshToken', { type: () => String, nullable: true }) refreshToken: string | null,
    @GqlCtx() ctx: GatewayContext,
  ): Promise<ApiStudentTokensResponse> {
    const token = this.refreshCookie.resolve(ctx.req, refreshToken ?? undefined);
    const { tokens } = await this.refreshAccountSessionService.guardian(token, ctx.fingerprint);
    return { success: true, message: 'تم التجديد', tokens: this.tokenTransport.deliver(tokens, ctx.res) };
  }

  @UseGuards(GuardianAuthGuard)
  @Query(() => ApiGuardianHomeResponse, { name: 'guardianHome', description: '«أبنائي» — المعتمدين بأسمائهم وعدد المعلّق' })
  async guardianHome(@Args('host') _host: string, @CurrentGuardian() guardian: GuardianContext): Promise<ApiGuardianHomeResponse> {
    const { approved, pending } = await this.manageGuardianLinksService.forGuardian(guardian.platform, guardian.account, guardian.email);
    const names = await this.findPlatformAccountNamesService.execute(guardian.platform, approved.map((link) => String(link.student)));
    return {
      success: true,
      message: 'تم',
      email: guardian.email,
      children: approved.map((link) => ({ link: String(link._id), name: names.get(String(link.student)) ?? '—' })),
      pending,
    };
  }

  @UseGuards(GuardianAuthGuard)
  @Mutation(() => BaseResponse, { name: 'requestGuardianLink', description: 'طلب ربط برقم الطالب — الردّ واحد دايمًا والقرار للإدارة' })
  async requestGuardianLink(@Args('input') input: ApiRequestGuardianLinkInput, @CurrentGuardian() guardian: GuardianContext): Promise<BaseResponse> {
    await this.manageGuardianLinksService.request(guardian.platform, guardian.account, guardian.email, input);
    return { success: true, message: 'تم استلام طلبك، وسيظهر الابن هنا بعد أن تعتمده إدارة المنصّة' };
  }

  @UseGuards(GuardianAuthGuard)
  @Query(() => ApiGuardianChildResponse, { name: 'guardianChild', description: 'تقدّم الابن — المعتمد بس، والنتايج المعلنة بس' })
  async guardianChild(
    @Args('host') _host: string,
    @Args('link', { type: () => ID }) linkId: string,
    @CurrentGuardian() guardian: GuardianContext,
  ): Promise<ApiGuardianChildResponse> {
    const link = await this.manageGuardianLinksService.approvedLink(guardian.platform, guardian.account, linkId);
    const student = String(link.student);
    const now = new Date();
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(now);
    const from = cairoDateTime(day, '00:00');
    const [names, lessons, attendance, exams, sessions] = await Promise.all([
      this.findPlatformAccountNamesService.execute(guardian.platform, [student]),
      this.findStudentLessonsService.execute(guardian.platform, student),
      this.findStudentAttendanceService.execute(guardian.platform, student),
      this.findStudentExamsService.execute(guardian.platform, student, null),
      this.findClassSessionsService.forStudent(guardian.platform, student, from, new Date(from.getTime() + 24 * 3_600_000)),
    ]);

    const assessments: ApiGuardianAssessment[] = exams
      .filter((row) => row.exam.status !== ExamStatus.DRAFT)
      .map((row) => {
        const visible = canSeeResult(row.exam, row.attempt, now);
        const attempt = row.attempt;
        const state = attempt
          ? attempt.status === AttemptStatus.IN_PROGRESS
            ? 'in_progress'
            : visible
              ? 'result'
              : 'submitted'
          : examClosed(row.exam, now)
            ? 'missed'
            : 'not_started';
        return {
          title: row.exam.title,
          homework: row.exam.kind === ExamKind.HOMEWORK,
          state,
          score: visible ? (attempt?.score ?? null) : null,
          maxScore: visible ? (attempt?.maxScore ?? null) : null,
          closesAt: row.exam.closesAt ?? null,
        };
      })
      .slice(0, 30);

    return {
      success: true,
      message: 'تم',
      name: names.get(student) ?? '—',
      today: sessions.map((session) => ({
        title: session.title,
        startsAt: session.startsAt,
        durationMin: session.durationMin,
        place: session.mode === ClassSessionMode.IN_PERSON ? (session.place ?? null) : null,
        online: session.mode === ClassSessionMode.ONLINE,
        cancelled: session.status === ClassSessionStatus.CANCELLED,
      })),
      attendance: {
        ...attendance.counts,
        recent: attendance.recent.slice(0, 15).map((row) => ({ title: row.title, startsAt: row.startsAt, status: row.status, lateMinutes: row.lateMinutes })),
      },
      courses: lessons.map((course) => ({
        title: course.title,
        completed: course.completed,
        total: course.total,
        lessons: course.lessons.map((lesson) => ({
          title: lesson.title,
          kind: lesson.kind,
          opened: lesson.opened,
          coverage: lesson.coverage,
          completed: lesson.completed,
          homework: lesson.homework,
        })),
      })),
      assessments,
    };
  }
}
