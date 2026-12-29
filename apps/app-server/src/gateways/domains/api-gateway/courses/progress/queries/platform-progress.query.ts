import { FindScopedStudentsService } from 'src/domains/courses/access/services';
import { currentStaffScope, inScope } from 'src/shared/utils/staff-scope.util';
import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import {
  FindLessonCheckpointAnswersService,
  FindStudentProgressService,
} from 'src/domains/courses/progress/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ApiLessonCheckpointAnswersResponse, ApiStudentProgressResponse } from '../models/progress.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformProgressQuery {
  constructor(
    private readonly findStudentProgressService: FindStudentProgressService,
    private readonly findLessonCheckpointAnswersService: FindLessonCheckpointAnswersService,
    private readonly findScopedStudentsService: FindScopedStudentsService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @CourseScoped('assert الطالب + كورساته بس (currentStaffScope)')
  @Query(() => ApiStudentProgressResponse, {
    name: 'platformStudentProgress',
    description: 'تقدّم طالب في الكورسات اللي بدأها',
  })
  async platformStudentProgress(
    @Args('student', { type: () => ID }) student: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiStudentProgressResponse> {
    await this.findScopedStudentsService.assert(String(platform._id), student);
    const scope = currentStaffScope();
    const rows = (await this.findStudentProgressService.execute(String(platform._id), student)).filter((row) =>
      inScope(scope, row.course._id as never),
    );

    return {
      success: true,
      message: 'تم جلب تقدّم الطالب',
      courses: rows.map((row) => ({
        course: String(row.course._id),
        title: row.course.title,
        slug: row.course.slug,
        certificate: row.course.certificate,
        completion: {
          total: row.total,
          completed: row.completed,
          ratio: row.ratio,
          finished: row.finished,
        },
        lastActivityAt: row.lastActivityAt,
      })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @CourseScoped('FindLessonService بيقيّد الدرس بكورساته (currentStaffScope)')
  @Query(() => ApiLessonCheckpointAnswersResponse, {
    name: 'lessonCheckpointAnswers',
    description: 'إجابات الطلاب على أسئلة درس فيديو — كل طالب حاول كام مرّة واختار إيه',
  })
  async lessonCheckpointAnswers(
    @Args('lesson', { type: () => ID }) lesson: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiLessonCheckpointAnswersResponse> {
    const { students } = await this.findLessonCheckpointAnswersService.execute(String(platform._id), lesson);

    return {
      success: true,
      message: 'تم جلب إجابات الطلاب',
      students: students.map((row) => ({
        student: row.student,
        lastActivityAt: row.lastActivityAt,
        answers: row.answers.map((answer) => ({
          checkpoint: String(answer.checkpoint),
          attempts: answer.attempts,
          passed: Boolean(answer.passedAt),
          passedAt: answer.passedAt ?? null,
          choices: (answer.choices ?? []).map(({ option, text, correct, at }) => ({ option, text, correct, at })),
        })),
      })),
    };
  }
}
