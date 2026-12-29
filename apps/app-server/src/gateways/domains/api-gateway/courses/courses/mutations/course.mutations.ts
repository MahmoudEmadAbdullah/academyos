import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import {
  CreateCourseService,
  DeleteCourseService,
  PublishCourseService,
  ReorderCoursesService,
  UpdateCourseService,
} from 'src/domains/courses/courses/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { SetCourseInstructorsService } from 'src/domains/courses/instructors/services';
import { SetCourseCategoriesService } from 'src/domains/courses/categories/services';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ConsumeLimit, CurrentPlatform, CurrentUser, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { ApiCreateCourseInput, ApiUpdateCourseInput } from '../inputs/course.inputs';
import { ApiCourseActionResponse, ApiCourseResponse } from '../models/course.model';
import { toApiCourse } from '../models/course.mapper';
import { CourseStatus, PlatformAction } from '@academyos/enums';

@Resolver()
export class CourseMutations {
  constructor(
    private readonly createCourseService: CreateCourseService,
    private readonly updateCourseService: UpdateCourseService,
    private readonly publishCourseService: PublishCourseService,
    private readonly deleteCourseService: DeleteCourseService,
    private readonly reorderCoursesService: ReorderCoursesService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
    private readonly setCourseInstructorsService: SetCourseInstructorsService,
    private readonly setCourseCategoriesService: SetCourseCategoriesService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @ConsumeLimit('courses')
  @Mutation(() => ApiCourseResponse, { name: 'createCourse', description: 'كورس جديد — مسوّدة' })
  async createCourse(
    @Args('input') input: ApiCreateCourseInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiCourseResponse> {
    const { instructor, categories: categoryIds, ...data } = input;
    const platformId = String(platform._id);
    const [instructors, categories] = await Promise.all([
      this.setCourseInstructorsService.validate(platformId, [instructor]),
      categoryIds?.length ? this.setCourseCategoriesService.validate(platformId, categoryIds) : Promise.resolve([]),
    ]);
    let course = await this.createCourseService.execute(platformId, userId ?? null, { ...data, instructors });
    if (categories.length) course = await this.setCourseCategoriesService.execute(platformId, String(course._id), categories);
    return { success: true, message: 'تم إنشاء الكورس', course: toApiCourse(course) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformCourseService · FindLessonService · FindCourseSectionService بيقروا currentStaffScope')
  @Mutation(() => ApiCourseResponse, { name: 'updateCourse' })
  async updateCourse(
    @Args('input') input: ApiUpdateCourseInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseResponse> {
    const { course: id, ...data } = input;
    const course = await this.updateCourseService.execute(String(platform._id), id, data);
    if (course.status === CourseStatus.PUBLISHED) await this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تم حفظ الكورس', course: toApiCourse(course) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformCourseService · FindLessonService · FindCourseSectionService بيقروا currentStaffScope')
  @Mutation(() => ApiCourseResponse, {
    name: 'publishCourse',
    description: '`publish: false` بيرجّعه مسوّدة — الطلاب مابيشوفوهوش',
  })
  async publishCourse(
    @Args('course', { type: () => ID }) id: string,
    @Args('publish', { type: () => Boolean }) publish: boolean,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseResponse> {
    const course = await this.publishCourseService.execute(String(platform._id), id, publish);
    await this.purgePlatformCacheService.execute(String(platform._id));
    return {
      success: true,
      message: publish ? 'تم نشر الكورس' : 'أُعيد الكورس إلى المسوّدة',
      course: toApiCourse(course),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => ApiCourseResponse, { name: 'deleteCourse', description: 'حذف الكورس بأقسامه ودروسه' })
  async deleteCourse(
    @Args('course', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseResponse> {
    const course = await this.deleteCourseService.execute(String(platform._id), id);
    if (course.status === CourseStatus.PUBLISHED) await this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تم حذف الكورس', course: toApiCourse(course) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => ApiCourseActionResponse, {
    name: 'reorderCourses',
    description: 'ترتيب المتجر — كل كورسات المنصّة بالترتيب الجديد',
  })
  async reorderCourses(
    @Args('courses', { type: () => [ID] }) ids: string[],
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseActionResponse> {
    await this.reorderCoursesService.execute(String(platform._id), ids);
    await this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تم الترتيب' };
  }
}
