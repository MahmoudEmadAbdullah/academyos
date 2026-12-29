import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { Types } from 'mongoose';
import {
  CreateCourseSectionService,
  CreateLessonService,
  DeleteCourseSectionService,
  DeleteLessonService,
  FindPlatformCourseService,
  GetCourseOutlineService,
  MoveCourseItemService,
  ReorderCourseItemsService,
  UpdateCourseSectionService,
  UpdateLessonService,
} from 'src/domains/courses/courses/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import {
  ApiCreateCourseSectionInput,
  ApiCreateLessonInput,
  ApiMoveCourseItemInput,
  ApiReorderCourseItemsInput,
  ApiUpdateLessonInput,
} from '../inputs/course.inputs';
import { ApiCourseOutlineResponse, ApiLessonResponse } from '../models/course.model';
import { toApiCourse, toApiLesson, toApiSection } from '../models/course.mapper';
import { CourseStatus, PlatformAction } from '@academyos/enums';

@Resolver()
export class CourseTreeMutations {
  constructor(
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly getCourseOutlineService: GetCourseOutlineService,
    private readonly createCourseSectionService: CreateCourseSectionService,
    private readonly updateCourseSectionService: UpdateCourseSectionService,
    private readonly deleteCourseSectionService: DeleteCourseSectionService,
    private readonly createLessonService: CreateLessonService,
    private readonly updateLessonService: UpdateLessonService,
    private readonly deleteLessonService: DeleteLessonService,
    private readonly moveCourseItemService: MoveCourseItemService,
    private readonly reorderCourseItemsService: ReorderCourseItemsService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformCourseService · FindLessonService · FindCourseSectionService بيقروا currentStaffScope')
  @Mutation(() => ApiCourseOutlineResponse, { name: 'createCourseSection' })
  async createCourseSection(
    @Args('input') input: ApiCreateCourseSectionInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseOutlineResponse> {
    const section = await this.createCourseSectionService.execute(String(platform._id), input.course, input);
    return this.outline(platform, section.course, 'تم إضافة القسم');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformCourseService · FindLessonService · FindCourseSectionService بيقروا currentStaffScope')
  @Mutation(() => ApiCourseOutlineResponse, { name: 'renameCourseSection' })
  async renameCourseSection(
    @Args('section', { type: () => ID }) id: string,
    @Args('title', { type: () => String }) title: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseOutlineResponse> {
    const section = await this.updateCourseSectionService.execute(String(platform._id), id, title);
    return this.outline(platform, section.course, 'تم تغيير الاسم');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformCourseService · FindLessonService · FindCourseSectionService بيقروا currentStaffScope')
  @Mutation(() => ApiCourseOutlineResponse, {
    name: 'deleteCourseSection',
    description: 'بيحذف القسم بس — دروسه وأقسامه الفرعية بتطلع لأبوه',
  })
  async deleteCourseSection(
    @Args('section', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseOutlineResponse> {
    const section = await this.deleteCourseSectionService.execute(String(platform._id), id);
    return this.outline(platform, section.course, 'تم حذف القسم');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformCourseService · FindLessonService · FindCourseSectionService بيقروا currentStaffScope')
  @Mutation(() => ApiCourseOutlineResponse, { name: 'createLesson', description: 'درس فاضي في آخر مكانه' })
  async createLesson(
    @Args('input') input: ApiCreateLessonInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseOutlineResponse> {
    const lesson = await this.createLessonService.execute(String(platform._id), input.course, input);
    return this.outline(platform, lesson.course, 'تم إضافة الدرس');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformCourseService · FindLessonService · FindCourseSectionService بيقروا currentStaffScope')
  @Mutation(() => ApiLessonResponse, { name: 'updateLesson' })
  async updateLesson(
    @Args('input') input: ApiUpdateLessonInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiLessonResponse> {
    const { lesson: id, ...data } = input;
    const lesson = await this.updateLessonService.execute(String(platform._id), id, data);
    const course = await this.findPlatformCourseService.execute(String(platform._id), String(lesson.course));
    await this.purgeIfPublished(platform, course.status);
    return { success: true, message: 'تم حفظ الدرس', lesson: toApiLesson(lesson) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformCourseService · FindLessonService · FindCourseSectionService بيقروا currentStaffScope')
  @Mutation(() => ApiCourseOutlineResponse, { name: 'deleteLesson' })
  async deleteLesson(
    @Args('lesson', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseOutlineResponse> {
    const lesson = await this.deleteLessonService.execute(String(platform._id), id);
    return this.outline(platform, lesson.course, 'تم حذف الدرس');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformCourseService · FindLessonService · FindCourseSectionService بيقروا currentStaffScope')
  @Mutation(() => ApiCourseOutlineResponse, {
    name: 'moveCourseItem',
    description: 'نقل قسم أو درس لقسم تاني (أو للجذر) — بيتحط في آخره',
  })
  async moveCourseItem(
    @Args('input') input: ApiMoveCourseItemInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseOutlineResponse> {
    const course = await this.moveCourseItemService.execute(String(platform._id), input.item, input.target ?? null);
    return this.outline(platform, course, 'تم النقل');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @CourseScoped('التقييد ضمني: FindPlatformCourseService · FindLessonService · FindCourseSectionService بيقروا currentStaffScope')
  @Mutation(() => ApiCourseOutlineResponse, {
    name: 'reorderCourseItems',
    description: 'ترتيب عناصر أب واحد — القايمة كاملة',
  })
  async reorderCourseItems(
    @Args('input') input: ApiReorderCourseItemsInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseOutlineResponse> {
    const course = await this.reorderCourseItemsService.execute(
      String(platform._id),
      input.course,
      input.parent ?? null,
      input.items,
    );
    return this.outline(platform, course, 'تم الترتيب');
  }

  private async purgeIfPublished(platform: PlatformDocument, status: CourseStatus): Promise<void> {
    if (status === CourseStatus.PUBLISHED) await this.purgePlatformCacheService.execute(String(platform._id));
  }

  private async outline(
    platform: PlatformDocument,
    courseId: Types.ObjectId,
    message: string,
  ): Promise<ApiCourseOutlineResponse> {
    const course = await this.findPlatformCourseService.execute(String(platform._id), String(courseId));
    const outline = await this.getCourseOutlineService.execute(course._id as Types.ObjectId);

    await this.purgeIfPublished(platform, course.status);

    return {
      success: true,
      message,
      course: toApiCourse(course),
      sections: outline.sections.map(toApiSection),
      lessons: outline.lessons.map(toApiLesson),
    };
  }
}
