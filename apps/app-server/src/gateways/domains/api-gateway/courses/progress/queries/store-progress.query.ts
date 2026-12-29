import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindCourseCertificateService } from 'src/domains/courses/certificates/services';
import { FindPublishedCourseService } from 'src/domains/courses/courses/services';
import {
  FindCourseProgressService,
  GetCourseCompletionService,
} from 'src/domains/courses/progress/services';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { ApiCourseProgressResponse } from '../models/progress.model';
import { toApiLessonProgress } from '../models/progress.mapper';

@Resolver()
export class StoreProgressQuery {
  constructor(
    private readonly findPublishedCourseService: FindPublishedCourseService,
    private readonly findCourseProgressService: FindCourseProgressService,
    private readonly getCourseCompletionService: GetCourseCompletionService,
    private readonly findCourseCertificateService: FindCourseCertificateService,
  ) {}

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiCourseProgressResponse, {
    name: 'storeCourseProgress',
    description: 'تقدّم الطالب في كورس — الدروس اللي بدأها ونسبة الإتمام',
  })
  async storeCourseProgress(
    @Args('host') _host: string,
    @Args('slug') slug: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiCourseProgressResponse> {
    const { course } = await this.findPublishedCourseService.execute(student.platform, slug);

    const [lessons, completion, certificate] = await Promise.all([
      this.findCourseProgressService.execute(student.platformAccount, course._id as never),
      this.getCourseCompletionService.execute(student.platformAccount, course._id as never),
      this.findCourseCertificateService.execute(student.platformAccount, course._id as never),
    ]);

    return {
      success: true,
      message: 'تم جلب التقدّم',
      lessons: lessons.map(toApiLessonProgress),
      completion,
      certificateCode: certificate?.code ?? null,
    };
  }
}
