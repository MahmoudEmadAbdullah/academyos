import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ManageProfileShareService } from 'src/domains/accounts/platform-accounts/services';
import { FindStudentCertificatesService } from 'src/domains/courses/certificates/services';
import { FindStudentProgressService } from 'src/domains/courses/progress/services';
import { FindStudentExamsService } from 'src/domains/exams/attempts/services';
import { GetPracticeOverviewService } from 'src/domains/exams/practice/services';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { ResolveMediaUrlsService } from 'src/domains/themes/render/services';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { toStoreExam } from '../../exams/models/exam.mappers';
import { ApiProfileShareResponse, ApiStudentProfile, ApiStudentProfileResponse } from './student-profile.models';
import { CourseStatus, ProfileShareActionInput } from '@academyos/enums';

const MAX_EXAMS = 12;

@Resolver()
export class StudentProfileResolver {
  constructor(
    private readonly manageProfileShareService: ManageProfileShareService,
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly findStudentProgressService: FindStudentProgressService,
    private readonly findStudentCertificatesService: FindStudentCertificatesService,
    private readonly findStudentExamsService: FindStudentExamsService,
    private readonly getPracticeOverviewService: GetPracticeOverviewService,
    private readonly resolveMediaUrlsService: ResolveMediaUrlsService,
  ) {}

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiProfileShareResponse, { name: 'myProfileShare', description: 'حالة مشاركة ملف الإنجاز ورابطه' })
  async myProfileShare(@Args('host') _host: string, @CurrentStudent() student: StudentContext): Promise<ApiProfileShareResponse> {
    const state = await this.manageProfileShareService.state(student.platform, student.platformAccount);
    return { success: true, message: 'تم', ...state };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiProfileShareResponse, { name: 'setProfileShare', description: 'فتح ملف الإنجاز أو قفله أو إنشاء رابط جديد يبطّل القديم' })
  async setProfileShare(
    @Args('host') _host: string,
    @Args('action', { type: () => ProfileShareActionInput }) action: ProfileShareActionInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiProfileShareResponse> {
    const state = await this.manageProfileShareService.apply(student.platform, student.platformAccount, action);
    const message =
      action === ProfileShareActionInput.DISABLE
        ? 'تم إيقاف مشاركة الملف'
        : action === ProfileShareActionInput.ROTATE
          ? 'تم إنشاء رابط جديد، ولم يعد الرابط السابق يعمل'
          : 'تم تفعيل مشاركة الملف';
    return { success: true, message, ...state };
  }

  @Query(() => ApiStudentProfileResponse, { name: 'studentProfile', description: 'عام — ملف إنجاز طالب برابط المشاركة' })
  async studentProfile(@Args('host') host: string, @Args('token') token: string): Promise<ApiStudentProfileResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const platformId = String(platform._id);
    const account = await this.manageProfileShareService.resolve(platformId, token.slice(0, 120));
    if (!account) return { success: false, message: 'الملف غير متاح', profile: null };

    const accountId = String(account._id);
    const now = new Date();
    const [progress, certificates, examRows, practice] = await Promise.all([
      this.findStudentProgressService.execute(platformId, accountId),
      this.findStudentCertificatesService.execute(platformId, accountId),
      this.findStudentExamsService.execute(platformId, accountId, null),
      this.getPracticeOverviewService.execute(platformId, accountId).catch(() => null),
    ]);

    const courses = progress
      .filter((row) => row.course.status === CourseStatus.PUBLISHED && row.completed > 0)
      .map((row) => ({
        title: row.course.title,
        slug: row.course.slug,
        cover: row.course.cover ?? null,
        completed: row.completed,
        total: row.total,
        finished: row.finished,
        lastActivityAt: row.lastActivityAt,
      }));

    const exams = examRows
      .map((row) => ({ store: toStoreExam({ exam: row.exam, attempt: row.attempt, form: null }, now), row }))
      .filter(({ store }) => store.result !== null)
      .map(({ store, row }) => ({
        title: store.title,
        score: store.result!.score,
        maxScore: store.result!.maxScore,
        at: row.attempt?.submittedAt ?? row.exam.closesAt ?? null,
      }))
      .sort((a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0))
      .slice(0, MAX_EXAMS);

    const profile: ApiStudentProfile = {
      name: account.displayName ?? null,
      joinedAt: account.joinedAt,
      courses: await this.resolveMediaUrlsService.execute(courses),
      certificates: certificates.map((row) => ({ courseTitle: row.courseTitle, code: row.code, issuedAt: row.issuedAt })),
      exams,
      practice:
        practice && practice.totals.answered > 0
          ? {
              streak: practice.streak.current,
              bestStreak: practice.streak.best,
              answered: practice.totals.answered,
              correct: practice.totals.correct,
              topics: [...practice.topics].sort((a, b) => b.percent - a.percent).slice(0, 8),
            }
          : null,
      generatedAt: now,
    };

    return { success: true, message: 'تم', profile };
  }
}
