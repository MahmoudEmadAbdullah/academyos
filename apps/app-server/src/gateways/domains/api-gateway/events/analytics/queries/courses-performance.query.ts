import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformAccountNamesService } from 'src/domains/accounts/platform-accounts/services';
import {
  GetCourseLearnersProgressService,
  GetCoursesPerformanceService,
  GetLessonHeatmapService,
} from 'src/domains/courses/progress/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { RequireFeature, CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { ApiCourseLearnersProgressInput } from '../inputs/course-learners-progress.input';
import {
  ApiCourseLearnersProgressResponse,
  ApiCoursesPerformanceResponse,
  ApiLessonHeatmapResponse,
} from '../models/courses-performance.model';
import { AnalyticsPeriod, PlatformAction } from '@academyos/enums';

@Resolver()
export class CoursesPerformanceQuery {
  constructor(
    private readonly getCoursesPerformanceService: GetCoursesPerformanceService,
    private readonly getCourseLearnersProgressService: GetCourseLearnersProgressService,
    private readonly findPlatformAccountNamesService: FindPlatformAccountNamesService,
    private readonly getLessonHeatmapService: GetLessonHeatmapService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ANALYTICS_READ)
  @RequireFeature('advanced_analytics')
  @CourseScoped('GetLessonHeatmapService بيقيّد الدرس بكورساته (currentStaffScope)')
  @Query(() => ApiLessonHeatmapResponse, {
    name: 'lessonHeatmap',
    description: 'كام طالب شاف كل جزء من درس فيديو، وفين بيسيبوه',
  })
  async lessonHeatmap(
    @Args('lesson', { type: () => ID }) lesson: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiLessonHeatmapResponse> {
    const data = await this.getLessonHeatmapService.execute(String(platform._id), lesson);
    return { success: true, message: 'تم جلب خريطة المشاهدة', data };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ANALYTICS_READ)
  @RequireFeature('advanced_analytics')
  @CourseScoped('GetCoursesPerformanceService بكورساته (currentStaffScope)')
  @Query(() => ApiCoursesPerformanceResponse, {
    name: 'coursesPerformance',
    description: 'لكل كورس: مين شاف صفحته، مين دخله، مين بدأه، ومين خلّصه',
  })
  async coursesPerformance(
    @Args('period', { type: () => AnalyticsPeriod, defaultValue: AnalyticsPeriod.LAST_30_DAYS }) period: AnalyticsPeriod,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCoursesPerformanceResponse> {
    const courses = await this.getCoursesPerformanceService.execute(String(platform._id), period);
    return { success: true, message: 'تم جلب أداء الكورسات', data: { period, courses } };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ANALYTICS_READ)
  @RequireFeature('advanced_analytics')
  @CourseScoped('GetCourseLearnersProgressService بيبدأ من FindPlatformCourseService (currentStaffScope)')
  @Query(() => ApiCourseLearnersProgressResponse, {
    name: 'courseLearnersProgress',
    description: 'كل طالب أنجز قد إيه في كل درس من الكورس',
  })
  async courseLearnersProgress(
    @Args('input', { type: () => ApiCourseLearnersProgressInput }) input: ApiCourseLearnersProgressInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseLearnersProgressResponse> {
    const platformId = String(platform._id);
    const result = await this.getCourseLearnersProgressService.execute(platformId, input.course, input);

    const names = await this.findPlatformAccountNamesService.execute(
      platformId,
      result.learners.map((learner) => learner.platformAccount),
    );

    return {
      success: true,
      message: 'تم جلب تقدّم الطلاب',
      data: {
        course: {
          _id: String(result.course._id),
          title: result.course.title,
          slug: result.course.slug,
          status: result.course.status,
          access: result.course.access ?? null,
        },
        lessons: result.lessons,
        learners: result.learners.map((learner) => ({
          ...learner,
          name: names.get(learner.platformAccount) ?? null,
        })),
      },
      pagination: result.pagination,
    };
  }
}
