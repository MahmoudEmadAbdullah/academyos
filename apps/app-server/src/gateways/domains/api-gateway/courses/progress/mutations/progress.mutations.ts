import { ForbiddenException, UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { CheckCourseAccessService } from 'src/domains/courses/access/services';
import { FindPublishedLessonService } from 'src/domains/courses/courses/services';
import {
  AnswerCheckpointService,
  CompleteLessonService,
  GetCourseCompletionService,
  RecordLessonProgressService,
} from 'src/domains/courses/progress/services';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import {
  ApiAnswerCheckpointInput,
  ApiCompleteLessonInput,
  ApiRecordLessonProgressInput,
} from '../inputs/progress.inputs';
import { ApiCheckpointAnswerResponse, ApiLessonProgressResponse } from '../models/progress.model';
import { toApiLessonProgress } from '../models/progress.mapper';

@Resolver()
export class ProgressMutations {
  constructor(
    private readonly findPublishedLessonService: FindPublishedLessonService,
    private readonly checkCourseAccessService: CheckCourseAccessService,
    private readonly recordLessonProgressService: RecordLessonProgressService,
    private readonly completeLessonService: CompleteLessonService,
    private readonly getCourseCompletionService: GetCourseCompletionService,
    private readonly answerCheckpointService: AnswerCheckpointService,
  ) {}

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiLessonProgressResponse, {
    name: 'recordLessonProgress',
    description: 'نبضة من المشغّل — الفترات تراكمية، والسيرفر بيقصّ الزيادة',
  })
  async recordLessonProgress(
    @Args('input') input: ApiRecordLessonProgressInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiLessonProgressResponse> {
    const lesson = await this.authorize(input.host, input.course, input.lesson, student);

    const progress = await this.recordLessonProgressService.execute({
      platform: student.platform,
      platformAccount: student.platformAccount,
      lesson,
      ranges: input.ranges.map(({ start, end }): [number, number] => [start, end]),
      position: input.position,
      plays: (input.plays ?? []).map(({ start, end }): [number, number] => [start, end]),
      playId: input.playId ?? null,
      seq: input.seq ?? null,
    });

    return {
      success: true,
      message: 'تم تسجيل التقدّم',
      progress: toApiLessonProgress(progress),
      completion: await this.getCourseCompletionService.execute(student.platformAccount, lesson.course),
    };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiLessonProgressResponse, {
    name: 'completeLesson',
    description: '«خلّصت» — للدرس النصّي والملف بس',
  })
  async completeLesson(
    @Args('input') input: ApiCompleteLessonInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiLessonProgressResponse> {
    const lesson = await this.authorize(input.host, input.course, input.lesson, student);

    const progress = await this.completeLessonService.execute(
      student.platform,
      student.platformAccount,
      lesson,
    );

    return {
      success: true,
      message: 'تم تسجيل إتمام الدرس',
      progress: toApiLessonProgress(progress),
      completion: await this.getCourseCompletionService.execute(student.platformAccount, lesson.course),
    };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiCheckpointAnswerResponse, {
    name: 'answerCheckpoint',
    description: 'إجابة سؤال داخل الفيديو — بترجّع صح/غلط من غير الإجابة الصح',
  })
  async answerCheckpoint(
    @Args('input') input: ApiAnswerCheckpointInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiCheckpointAnswerResponse> {
    const lesson = await this.authorize(input.host, input.course, input.lesson, student);

    const result = await this.answerCheckpointService.execute({
      platform: student.platform,
      platformAccount: student.platformAccount,
      lesson,
      checkpoint: input.checkpoint,
      answer: input.answer,
    });

    return {
      success: true,
      message: result.correct ? 'إجابة صحيحة' : 'إجابة غير صحيحة — حاول مرّة أخرى',
      ...result,
    };
  }

  private async authorize(_host: string, courseSlug: string, lessonId: string, student: StudentContext) {
    const { course, lesson } = await this.findPublishedLessonService.execute(
      student.platform,
      courseSlug,
      lessonId,
    );

    const access = await this.checkCourseAccessService.execute(student.platformAccount, course, {
      preview: lesson.preview,
    });
    if (!access.allowed) {
      throw new ForbiddenException({ code: 'ACCESS_REQUIRED', message: 'هذا الكورس مغلق' });
    }

    return lesson;
  }
}
