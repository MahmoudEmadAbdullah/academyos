import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import {
  FindPlatformCourseService,
  FindPlatformCoursesService,
  GetCourseOutlineService,
} from 'src/domains/courses/courses/services';
import { FindPlatformCategoriesService } from 'src/domains/courses/categories/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { ApiFindCoursesInput } from '../inputs/course.inputs';
import { ApiCourseOutlineResponse, ApiCoursesResponse } from '../models/course.model';
import { toApiCourse, toApiLesson, toApiSection } from '../models/course.mapper';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformCoursesQuery {
  constructor(
    private readonly findPlatformCoursesService: FindPlatformCoursesService,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly getCourseOutlineService: GetCourseOutlineService,
    private readonly findPlatformCategoriesService: FindPlatformCategoriesService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(
    PlatformAction.PLATFORM_COURSES_READ,
    PlatformAction.PLATFORM_OFFERS_READ,
    PlatformAction.PLATFORM_REVIEWS_READ,
    PlatformAction.PLATFORM_SCHEDULE_READ,
    PlatformAction.PLATFORM_TUITION_MANAGE,
  )
  @CourseScoped('القايمة بتتفلتر ضمنيًّا في FindPlatformCoursesService (currentStaffScope)')
  @Query(() => ApiCoursesResponse, { name: 'platformCourses', description: 'كورسات المنصّة — المسوّدة والمنشورة' })
  async platformCourses(
    @Args('input', { type: () => ApiFindCoursesInput, nullable: true }) input: ApiFindCoursesInput | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCoursesResponse> {
    const platformId = String(platform._id);
    const { category, uncategorized, exactCategory, recent, ...rest } = input ?? {};
    const categories = category
      ? { in: exactCategory ? [category] : await this.findPlatformCategoriesService.scope(platformId, category) }
      : uncategorized
        ? { notIn: await this.findPlatformCategoriesService.allIds(platformId) }
        : undefined;
    const result = await this.findPlatformCoursesService.execute(platformId, { ...rest, categories, recent: Boolean(recent) });

    return {
      success: true,
      message: 'تم جلب الكورسات',
      data: result.data.map(toApiCourse),
      pagination: result.pagination,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_READ)
  @CourseScoped('التقييد ضمني: FindPlatformCourseService · FindLessonService · FindCourseSectionService بيقروا currentStaffScope')
  @Query(() => ApiCourseOutlineResponse, { name: 'platformCourse', description: 'كورس ومحتواه كامل — للمحرّر' })
  async platformCourse(
    @Args('course', { type: () => ID }) courseId: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseOutlineResponse> {
    const course = await this.findPlatformCourseService.execute(String(platform._id), courseId);
    const outline = await this.getCourseOutlineService.execute(course._id as never);

    return {
      success: true,
      message: 'تم جلب الكورس',
      course: toApiCourse(course),
      sections: outline.sections.map(toApiSection),
      lessons: outline.lessons.map(toApiLesson),
    };
  }
}
