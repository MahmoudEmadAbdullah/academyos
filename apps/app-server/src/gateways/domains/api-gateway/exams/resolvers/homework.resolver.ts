import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformAccountNamesService } from 'src/domains/accounts/platform-accounts/services/find-platform-account-names.service';
import { GetLessonFollowUpService } from 'src/domains/courses/progress/services/get-lesson-follow-up.service';
import { FindHomeworkSubmissionsService } from 'src/domains/exams/attempts/services/find-homework-submissions.service';
import { FindExamService } from 'src/domains/exams/exams/services/find-exam.service';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import {
  CourseScoped,
  CurrentPlatform,
  RequirePlatformAction,
} from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ApiLessonFollowUpResponse } from '../models/homework.models';
import { AttemptStatus, ExamStatus, PlatformAction } from '@academyos/enums';

@Resolver()
export class HomeworkResolver {
  constructor(
    private readonly getLessonFollowUpService: GetLessonFollowUpService,
    private readonly findHomeworkSubmissionsService: FindHomeworkSubmissionsService,
    private readonly findExamService: FindExamService,
    private readonly findPlatformAccountNamesService: FindPlatformAccountNamesService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_READ)
  @CourseScoped(
    'الدرس من FindLessonService والواجب من FindExamService — الاتنين مقيّدين بنطاق المدرّس (currentStaffScope)',
  )
  @Query(() => ApiLessonFollowUpResponse, {
    name: 'lessonFollowUp',
    description: 'متابعة طلاب درس: الفتح والتغطية والإتمام والواجب',
  })
  async lessonFollowUp(
    @Args('lesson', { type: () => ID }) lessonId: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiLessonFollowUpResponse> {
    const platformId = String(platform._id);
    const { lesson, rows } = await this.getLessonFollowUpService.execute(
      platformId,
      lessonId,
    );
    const exam = lesson.homework
      ? await this.findExamService
          .execute(platformId, String(lesson.homework))
          .catch(() => null)
      : null;
    const [submissions, names] = await Promise.all([
      exam
        ? this.findHomeworkSubmissionsService.execute(
            platformId,
            String(exam._id),
          )
        : Promise.resolve(new Map()),
      this.findPlatformAccountNamesService.execute(
        platformId,
        rows.map((row) => row.platformAccount),
      ),
    ]);
    const now = Date.now();
    const missedAfter =
      exam &&
      (exam.status === ExamStatus.CLOSED ||
        (exam.closesAt && exam.closesAt.getTime() <= now));

    return {
      success: true,
      message: 'تم جلب المتابعة',
      lesson: String(lesson._id),
      lessonTitle: lesson.title,
      homework: exam
        ? {
            _id: String(exam._id),
            title: exam.title,
            status: exam.status,
            opensAt: exam.opensAt ?? null,
            closesAt: exam.closesAt ?? null,
          }
        : null,
      rows: rows
        .map((row) => {
          const submission = submissions.get(row.platformAccount) ?? null;
          const homeworkState = !exam
            ? 'none'
            : submission
              ? submission.status === AttemptStatus.IN_PROGRESS
                ? 'in_progress'
                : submission.status === AttemptStatus.GRADED
                  ? 'graded'
                  : 'submitted'
              : missedAfter
                ? 'missed'
                : 'not_started';
          return {
            student: row.platformAccount,
            name: names.get(row.platformAccount) ?? '—',
            opened: row.opened,
            coverage: row.coverage,
            completed: row.completed,
            lastSeenAt: row.lastSeenAt,
            homeworkState,
            submission: submission
              ? {
                  status: submission.status,
                  score: submission.score,
                  maxScore: submission.maxScore,
                  submittedAt: submission.submittedAt,
                }
              : null,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'ar')),
    };
  }
}
