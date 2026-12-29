import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { SCHOOL_STAGES } from 'src/shared/constants';
import {
  ApplyCategoryPresetService,
  CourseCatalogSettingsService,
  CourseCatalogSettingsView,
  DeleteCourseCategoryService,
  FindPlatformCategoriesService,
  FindStoreCategoriesService,
  PlatformCategoryRow,
  ReorderCourseCategoriesService,
  SaveCourseCategoryService,
  SetCourseCategoriesService,
  TranslateCategoriesService,
} from 'src/domains/courses/categories/services';
import { StoreCategory } from 'src/domains/courses/categories/utils/category-present.util';
import { FindDefaultPlatformLanguageService } from 'src/domains/platforms/platform-languages/services';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ResolveMediaUrlsService } from 'src/domains/themes/render/services';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  ApiApplyCategoryPresetInput,
  ApiSaveCourseCatalogSettingsInput,
  ApiSaveCourseCategoryInput,
} from '../inputs/category.inputs';
import {
  ApiApplyCategoryPresetResponse,
  ApiCategoryPresetsResponse,
  ApiCourseCatalogSettings,
  ApiCourseCatalogSettingsResponse,
  ApiCourseCategoriesOfCourseResponse,
  ApiCourseCategoriesResponse,
  ApiCourseCategory,
  ApiCourseCategoryResponse,
  ApiStoreCategoriesResponse,
  ApiStoreCategory,
  ApiStoreCategoryResponse,
} from '../models/category.model';
import { CourseStatus, PlatformAction } from '@academyos/enums';

const toApiSettings = (view: CourseCatalogSettingsView): ApiCourseCatalogSettings => ({
  preset: view.preset,
  chosen: view.chosen,
  levelOne: view.labels.one,
  levelTwo: view.labels.two,
});

const toApiCategory = (row: PlatformCategoryRow): ApiCourseCategory => {
  const { category } = row;
  return {
    _id: String(category._id),
    scid: category.scid,
    parent: category.parent ? String(category.parent) : null,
    slug: category.slug,
    name: category.name,
    shortName: category.shortName ?? null,
    description: category.description ?? null,
    icon: category.icon ?? null,
    cover: category.cover ?? null,
    coverUrl: category.cover ?? null,
    position: category.position ?? 0,
    hidden: Boolean(category.hidden),
    courses: row.courses,
    publishedCourses: row.published,
  };
};

@Resolver()
export class CategoriesResolver {
  constructor(
    private readonly saveCourseCategoryService: SaveCourseCategoryService,
    private readonly deleteCourseCategoryService: DeleteCourseCategoryService,
    private readonly reorderCourseCategoriesService: ReorderCourseCategoriesService,
    private readonly setCourseCategoriesService: SetCourseCategoriesService,
    private readonly findPlatformCategoriesService: FindPlatformCategoriesService,
    private readonly findStoreCategoriesService: FindStoreCategoriesService,
    private readonly courseCatalogSettingsService: CourseCatalogSettingsService,
    private readonly applyCategoryPresetService: ApplyCategoryPresetService,
    private readonly translateCategoriesService: TranslateCategoriesService,
    private readonly findDefaultPlatformLanguageService: FindDefaultPlatformLanguageService,
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly resolveMediaUrlsService: ResolveMediaUrlsService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_READ)
  @Query(() => ApiCourseCategoriesResponse, { name: 'courseCategories', description: 'تصنيفات المنصّة بالترتيب ونوع الكتالوج ومسمّياته' })
  async courseCategories(@CurrentPlatform() platform: PlatformDocument): Promise<ApiCourseCategoriesResponse> {
    const platformId = String(platform._id);
    const [result, settings] = await Promise.all([
      this.findPlatformCategoriesService.execute(platformId),
      this.courseCatalogSettingsService.find(platformId),
    ]);
    return {
      success: true,
      message: 'تم جلب التصنيفات',
      categories: await this.withCoverUrls(result.rows.map(toApiCategory)),
      settings: toApiSettings(settings),
      uncategorized: result.uncategorized,
      totalCourses: result.total,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_READ)
  @Query(() => ApiCategoryPresetsResponse, { name: 'categoryPresets', description: 'مراحل التعليم وصفوفها — بداية «المنصّة المدرسية»' })
  categoryPresets(): ApiCategoryPresetsResponse {
    return {
      success: true,
      message: 'تم جلب المراحل',
      stages: SCHOOL_STAGES.map((stage) => ({
        key: stage.key,
        slug: stage.slug,
        name: stage.name,
        icon: stage.icon,
        grades: stage.grades.map((grade, index) => ({ number: index + 1, slug: grade.slug, name: grade.name, short: grade.short })),
      })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => ApiCourseCategoryResponse, { name: 'saveCourseCategory', description: 'إضافة تصنيف أو تعديله أو نقله تحت تصنيف آخر' })
  async saveCourseCategory(
    @Args('input') input: ApiSaveCourseCategoryInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseCategoryResponse> {
    const platformId = String(platform._id);
    const category = await this.saveCourseCategoryService.execute(platformId, input);
    await this.purgePlatformCacheService.execute(platformId);
    const row = (await this.findPlatformCategoriesService.execute(platformId)).rows.find(
      (item) => String(item.category._id) === String(category._id),
    );
    const [api] = await this.withCoverUrls([toApiCategory(row ?? { category, courses: 0, published: 0 })]);
    return { success: true, message: input.id ? 'تم حفظ التعديلات' : 'تمت إضافة التصنيف', category: api };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteCourseCategory', description: 'حذف تصنيف — كورساته بتفضل من غير التصنيف ده' })
  async deleteCourseCategory(
    @Args('id', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<BaseResponse> {
    await this.deleteCourseCategoryService.execute(String(platform._id), id);
    await this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تم حذف التصنيف' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => BaseResponse, { name: 'reorderCourseCategories', description: 'ترتيب الإخوة تحت أب واحد (`parent` فاضي = المستوى الأول)' })
  async reorderCourseCategories(
    @Args('parent', { type: () => ID, nullable: true }) parent: string | null,
    @Args('ids', { type: () => [ID] }) ids: string[],
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<BaseResponse> {
    await this.reorderCourseCategoriesService.execute(String(platform._id), parent ?? null, ids);
    await this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تم حفظ الترتيب' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => ApiApplyCategoryPresetResponse, {
    name: 'applyCategoryPreset',
    description: '«منصّة مدرسية» — بيزرع المراحل والصفوف المختارة بلغة المنصّة، ومابيكرّرش الموجود',
  })
  async applyCategoryPreset(
    @Args('input') input: ApiApplyCategoryPresetInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiApplyCategoryPresetResponse> {
    const platformId = String(platform._id);
    const language = await this.findDefaultPlatformLanguageService.execute(platformId).catch(() => null);
    const { created } = await this.applyCategoryPresetService.execute(platformId, input.stages, language?.locale ?? 'ar');
    await this.purgePlatformCacheService.execute(platformId);
    return { success: true, message: 'تمت إضافة المراحل والصفوف', created };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => ApiCourseCatalogSettingsResponse, { name: 'saveCourseCatalogSettings', description: 'نوع المنصّة ومسمّيات المستويين' })
  async saveCourseCatalogSettings(
    @Args('input') input: ApiSaveCourseCatalogSettingsInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseCatalogSettingsResponse> {
    const settings = await this.courseCatalogSettingsService.save(String(platform._id), input);
    await this.purgePlatformCacheService.execute(String(platform._id));
    return { success: true, message: 'تم حفظ الإعدادات', settings: toApiSettings(settings) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => ApiCourseCategoriesOfCourseResponse, {
    name: 'setCourseCategories',
    description: 'تصنيفات الكورس بالترتيب (الأول رئيسي) — القائمة الفاضية = من غير تصنيف',
  })
  async setCourseCategories(
    @Args('course', { type: () => ID }) courseId: string,
    @Args('categories', { type: () => [ID] }) ids: string[],
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseCategoriesOfCourseResponse> {
    const course = await this.setCourseCategoriesService.execute(String(platform._id), courseId, ids);
    if (course.status === CourseStatus.PUBLISHED) await this.purgePlatformCacheService.execute(String(platform._id));
    return {
      success: true,
      message: 'تم حفظ تصنيفات الكورس',
      course: String(course._id),
      categories: (course.categories ?? []).map(String),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_COURSES_WRITE)
  @Mutation(() => BaseResponse, {
    name: 'moveCoursesToCategory',
    description: '«نقل إلى…» — كل الكورسات المحدّدة بتاخد نفس التصنيفات (استبدال). القائمة الفاضية = من غير تصنيف',
  })
  async moveCoursesToCategory(
    @Args('courses', { type: () => [ID] }) courses: string[],
    @Args('categories', { type: () => [ID] }) ids: string[],
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<BaseResponse> {
    const platformId = String(platform._id);
    const moved = await this.setCourseCategoriesService.executeMany(platformId, courses, ids);
    if (moved) await this.purgePlatformCacheService.execute(platformId);
    return { success: true, message: 'تم نقل الكورسات' };
  }

  @Query(() => ApiStoreCategoriesResponse, { name: 'storeCategories', description: 'عام — تصنيفات المنصّة الظاهرة بعدد كورساتها المنشورة' })
  async storeCategories(
    @Args('host') host: string,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية — فاضي = الأصل' })
    locale: string | null,
  ): Promise<ApiStoreCategoriesResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const platformId = String(platform._id);
    const [tree, settings] = await Promise.all([
      this.findStoreCategoriesService.tree(platformId),
      this.courseCatalogSettingsService.find(platformId),
    ]);
    const slugOf = new Map(tree.categories.map((row) => [row.id, row.slug]));
    return {
      success: true,
      message: 'تم جلب التصنيفات',
      categories: await this.toStore(platformId, tree.categories, tree.counts, slugOf, locale),
      preset: settings.preset,
      levelOne: settings.labels.one,
      levelTwo: settings.labels.two,
    };
  }

  @Query(() => ApiStoreCategoryResponse, { name: 'storeCategory', description: 'عام — تصنيف ظاهر بالرابط (أو برابط قديم) وأبوه وإخوته' })
  async storeCategory(
    @Args('host') host: string,
    @Args('slug') slug: string,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية — فاضي = الأصل' })
    locale: string | null,
  ): Promise<ApiStoreCategoryResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const platformId = String(platform._id);
    const found = await this.findStoreCategoriesService.bySlug(platformId, slug);
    if (!found) return { success: true, message: 'تم جلب التصنيف', category: null, redirect: null, parentCategory: null, related: [] };

    const tree = await this.findStoreCategoriesService.tree(platformId);
    const { category } = found;
    const parent = category.parent ? (tree.categories.find((row) => row.id === category.parent) ?? null) : null;
    const related = tree.categories.filter((row) => row.parent === (category.parent ?? category.id));
    const slugOf = new Map(tree.categories.map((row) => [row.id, row.slug]));
    const [main, ...rest] = await this.toStore(platformId, [category, ...(parent ? [parent] : []), ...related], tree.counts, slugOf, locale);
    return {
      success: true,
      message: 'تم جلب التصنيف',
      category: main,
      redirect: found.redirect,
      parentCategory: parent ? rest[0] : null,
      related: parent ? rest.slice(1) : rest,
    };
  }

  private async toStore(
    platformId: string,
    rows: StoreCategory[],
    counts: Map<string, number>,
    slugOf: Map<string, string>,
    locale: string | null,
  ): Promise<ApiStoreCategory[]> {
    const list = rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      href: row.href,
      parent: row.parent ? (slugOf.get(row.parent) ?? null) : null,
      name: row.name,
      shortName: row.shortName,
      description: row.description,
      icon: row.icon,
      cover: row.cover,
      courses: counts.get(row.id) ?? 0,
    }));
    await this.translateCategoriesService.execute(platformId, locale, list.map((item) => ({ id: item.id, target: item })));
    const resolved = await this.resolveMediaUrlsService.execute(list);
    return resolved.map(({ id: _id, ...item }) => item);
  }

  private async withCoverUrls(list: ApiCourseCategory[]): Promise<ApiCourseCategory[]> {
    const urls = await this.resolveMediaUrlsService.execute(list.map((item) => item.coverUrl));
    return list.map((item, index) => ({ ...item, coverUrl: urls[index] ?? null }));
  }
}
