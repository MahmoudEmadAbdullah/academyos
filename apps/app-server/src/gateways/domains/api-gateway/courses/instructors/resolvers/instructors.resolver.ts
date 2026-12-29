import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  DeleteInstructorService,
  FindPlatformInstructorsService,
  FindStoreInstructorsService,
  ReorderInstructorsService,
  SaveInstructorService,
  SetCourseInstructorsService,
  TranslateInstructorsService,
} from 'src/domains/courses/instructors/services';
import { StoreInstructor } from 'src/domains/courses/instructors/utils/instructor-present.util';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { FindStoreTimetableService } from 'src/domains/courses/schedule/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ResolveMediaUrlsService } from 'src/domains/themes/render/services';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiSaveInstructorInput } from '../inputs/instructor.inputs';
import { toApiInstructor } from '../models/instructor.mapper';
import {
  ApiCourseInstructorsResponse,
  ApiInstructor,
  ApiInstructorResponse,
  ApiInstructorsResponse,
  ApiStoreInstructor,
  ApiStoreInstructorResponse,
  ApiStoreInstructorScheduleResponse,
  ApiStoreInstructorsResponse,
} from '../models/instructor.model';
import { ClassSessionMode, CourseStatus, PlatformAction } from '@academyos/enums';

@Resolver()
export class InstructorsResolver {
  constructor(
    private readonly saveInstructorService: SaveInstructorService,
    private readonly deleteInstructorService: DeleteInstructorService,
    private readonly reorderInstructorsService: ReorderInstructorsService,
    private readonly setCourseInstructorsService: SetCourseInstructorsService,
    private readonly findPlatformInstructorsService: FindPlatformInstructorsService,
    private readonly findStoreInstructorsService: FindStoreInstructorsService,
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly resolveMediaUrlsService: ResolveMediaUrlsService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
    private readonly translateInstructorsService: TranslateInstructorsService,
    private readonly findStoreTimetableService: FindStoreTimetableService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_READ)
  @Query(() => ApiInstructorsResponse, { name: 'platformInstructors', description: 'مدرّسو المنصّة بالترتيب — المخفي والظاهر' })
  async platformInstructors(@CurrentPlatform() platform: PlatformDocument): Promise<ApiInstructorsResponse> {
    const rows = await this.findPlatformInstructorsService.execute(String(platform._id));
    return { success: true, message: 'تم جلب المدرّسين', instructors: await this.withPhotoUrls(rows.map(toApiInstructor)) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => ApiInstructorResponse, { name: 'saveInstructor', description: 'إضافة مدرّس أو تعديله' })
  async saveInstructor(
    @Args('input') input: ApiSaveInstructorInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiInstructorResponse> {
    const platformId = String(platform._id);
    const instructor = await this.saveInstructorService.execute(platformId, input);
    await this.purgePlatformCacheService.execute(platformId);
    const row = (await this.findPlatformInstructorsService.execute(platformId)).find(
      (item) => String(item.instructor._id) === String(instructor._id),
    );
    const [api] = await this.withPhotoUrls([toApiInstructor(row ?? { instructor })]);
    return { success: true, message: input.id ? 'تم حفظ التعديلات' : 'تمت إضافة المدرّس', instructor: api };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteInstructor', description: 'حذف مدرّس — كورساته بتفضل منشورة من غير اسمه' })
  async deleteInstructor(
    @Args('id', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<BaseResponse> {
    await this.deleteInstructorService.execute(String(platform._id), id);
    await this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تم حذف المدرّس' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => BaseResponse, { name: 'reorderInstructors', description: 'ترتيب ظهور المدرّسين في الموقع' })
  async reorderInstructors(
    @Args('ids', { type: () => [ID] }) ids: string[],
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<BaseResponse> {
    await this.reorderInstructorsService.execute(String(platform._id), ids);
    await this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تم حفظ الترتيب' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => ApiCourseInstructorsResponse, {
    name: 'setCourseInstructors',
    description: 'مدرّسو الكورس بالترتيب (الأول رئيسي) — القائمة الفاضية = الكورس باسم المنصّة',
  })
  async setCourseInstructors(
    @Args('course', { type: () => ID }) courseId: string,
    @Args('instructors', { type: () => [ID] }) ids: string[],
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseInstructorsResponse> {
    const course = await this.setCourseInstructorsService.execute(String(platform._id), courseId, ids);
    if (course.status === CourseStatus.PUBLISHED) await this.purgePlatformCacheService.execute(String(platform._id));
    return {
      success: true,
      message: 'تم حفظ مدرّسي الكورس',
      course: String(course._id),
      instructors: (course.instructors ?? []).map(String),
    };
  }

  @Query(() => ApiStoreInstructorsResponse, { name: 'storeInstructors', description: 'عام — مدرّسو المنصّة الظاهرين بالترتيب' })
  async storeInstructors(
    @Args('host') host: string,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية — فاضي = الأصل' })
    locale: string | null,
  ): Promise<ApiStoreInstructorsResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const rows = await this.findStoreInstructorsService.list(String(platform._id));
    return { success: true, message: 'تم جلب المدرّسين', instructors: await this.toStore(String(platform._id), rows, locale) };
  }

  @Query(() => ApiStoreInstructorResponse, { name: 'storeInstructor', description: 'عام — مدرّس ظاهر بالرابط' })
  async storeInstructor(
    @Args('host') host: string,
    @Args('slug') slug: string,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية — فاضي = الأصل' })
    locale: string | null,
  ): Promise<ApiStoreInstructorResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const row = await this.findStoreInstructorsService.bySlug(String(platform._id), slug);
    const [instructor] = row ? await this.toStore(String(platform._id), [row], locale) : [null];
    return { success: true, message: 'تم جلب المدرّس', instructor: instructor ?? null };
  }

  @Query(() => ApiStoreInstructorScheduleResponse, { name: 'storeInstructorSchedule', description: 'عام — مواعيد المدرّس الأسبوعية من لوحات الجدول المنشورة' })
  async storeInstructorSchedule(@Args('host') host: string, @Args('slug') slug: string): Promise<ApiStoreInstructorScheduleResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const row = await this.findStoreInstructorsService.bySlug(String(platform._id), slug);
    const slots = row ? await this.findStoreTimetableService.forInstructor(String(platform._id), row.id) : [];
    return {
      success: true,
      message: 'تم جلب مواعيد المدرّس',
      slots: slots.map(({ mode, ...slot }) => ({ ...slot, online: mode === ClassSessionMode.ONLINE })),
    };
  }

  @Query(() => ApiStoreInstructorScheduleResponse, { name: 'storeCourseSchedule', description: 'عام — مواعيد الكورس الأسبوعية (مجموعاته في الفروع والأونلاين) من لوحات الجدول المنشورة' })
  async storeCourseSchedule(@Args('host') host: string, @Args('slug') slug: string): Promise<ApiStoreInstructorScheduleResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const slots = await this.findStoreTimetableService.forCourse(String(platform._id), slug);
    return {
      success: true,
      message: 'تم جلب مواعيد الكورس',
      slots: slots.map(({ mode, ...slot }) => ({ ...slot, online: mode === ClassSessionMode.ONLINE })),
    };
  }

  private async toStore(platformId: string, rows: StoreInstructor[], locale: string | null): Promise<ApiStoreInstructor[]> {
    const [stats] = await Promise.all([
      this.findStoreInstructorsService.stats(platformId, rows.map((row) => row.id)),
      this.translateInstructorsService.execute(platformId, locale, rows.map((row) => ({ id: row.id, target: row }))),
    ]);
    const list = rows.map((row) => {
      const stat = stats.get(row.id);
      return {
        slug: row.slug,
        href: row.href,
        name: row.name,
        title: row.title,
        bio: row.bio,
        photo: row.photo,
        subjects: row.subjects,
        courses: stat?.courses ?? 0,
        ratingAverage: stat?.rating.average ?? null,
        ratingCount: stat?.rating.count ?? 0,
      };
    });
    return this.resolveMediaUrlsService.execute(list);
  }

  private async withPhotoUrls(list: ApiInstructor[]): Promise<ApiInstructor[]> {
    const urls = await this.resolveMediaUrlsService.execute(list.map((item) => item.photoUrl));
    return list.map((item, index) => ({ ...item, photoUrl: urls[index] ?? null }));
  }
}
