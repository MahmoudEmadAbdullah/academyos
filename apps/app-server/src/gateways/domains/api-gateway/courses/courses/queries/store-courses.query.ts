import { ForbiddenException, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Args, ID, Int, Query, Resolver } from '@nestjs/graphql';
import { FILE_ROUTE, STREAM_ROUTE, TRANSLATABLE_FIELDS } from 'src/shared/constants';
import { ApplyTranslationsService } from 'src/domains/translations/translations/services';
import { translationKey } from 'src/domains/translations/translations/translation.util';
import {
  EnsureMediaStreamService,
  OpenMediaFileService,
  OpenMediaStreamService,
} from 'src/domains/media/media/services';
import { SignStreamTokenService } from 'src/domains/cdn/streaming/services';
import { SignFileTokenService } from 'src/domains/cdn/files/services';
import {
  FindPublishedCourseService,
  FindPublishedCoursesService,
  FindPublishedLessonService,
} from 'src/domains/courses/courses/services';
import { FindPlatformAccountService } from 'src/domains/accounts/platform-accounts/services';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { ResolveMediaUrlsService } from 'src/domains/themes/render/services';
import { FindStoreInstructorsService, TranslateInstructorsService } from 'src/domains/courses/instructors/services';
import { FindStoreCategoriesService, TranslateCategoriesService } from 'src/domains/courses/categories/services';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { CheckCourseAccessService } from 'src/domains/courses/access/services';
import { FindPassedCheckpointsService } from 'src/domains/courses/progress/services';
import {
  ApiCourseStats,
  ApiStoreCourse,
  ApiStoreCourseResponse,
  ApiStoreCoursesResponse,
  ApiStoreDownload,
  ApiStoreLessonResponse,
  ApiStorePlayback,
} from '../models/course.model';
import { toApiSection, toApiStoreCheckpoints, toApiStoreLesson, toStoreCourse } from '../models/course.mapper';
import { REST_API_PREFIX } from '@academyos/constants';
import { LessonKind, TranslationResourceType } from '@academyos/enums';

@Resolver()
export class StoreCoursesQuery {
  constructor(
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly findPublishedCoursesService: FindPublishedCoursesService,
    private readonly findPublishedCourseService: FindPublishedCourseService,
    private readonly findPublishedLessonService: FindPublishedLessonService,
    private readonly findPlatformAccountService: FindPlatformAccountService,
    private readonly resolveMediaUrlsService: ResolveMediaUrlsService,
    private readonly checkCourseAccessService: CheckCourseAccessService,
    private readonly openMediaStreamService: OpenMediaStreamService,
    private readonly ensureMediaStreamService: EnsureMediaStreamService,
    private readonly signStreamTokenService: SignStreamTokenService,
    private readonly openMediaFileService: OpenMediaFileService,
    private readonly signFileTokenService: SignFileTokenService,
    private readonly findPassedCheckpointsService: FindPassedCheckpointsService,
    private readonly config: ConfigService,
    private readonly applyTranslationsService: ApplyTranslationsService,
    private readonly findStoreInstructorsService: FindStoreInstructorsService,
    private readonly translateInstructorsService: TranslateInstructorsService,
    private readonly findStoreCategoriesService: FindStoreCategoriesService,
    private readonly translateCategoriesService: TranslateCategoriesService,
  ) {}

  @Query(() => ApiStoreCoursesResponse, { name: 'storeCourses', description: 'عام — كورسات المتجر المنشورة' })
  async storeCourses(
    @Args('host') host: string,
    @Args('limit', { type: () => Int, nullable: true }) limit: number | null,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية — فاضي = الأصل' })
    locale: string | null,
    @Args('instructor', { type: () => String, nullable: true, description: 'رابط مدرّس — كورساته بس. مدرّس مخفي أو مش موجود = قائمة فاضية' })
    instructorSlug: string | null,
    @Args('category', { type: () => String, nullable: true, description: 'رابط تصنيف — كورساته وكورسات أبنائه. مخفي أو مش موجود = قائمة فاضية' })
    categorySlug: string | null,
  ): Promise<ApiStoreCoursesResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const platformId = String(platform._id);
    const [instructor, category] = await Promise.all([
      instructorSlug?.trim() ? this.findStoreInstructorsService.bySlug(platformId, instructorSlug) : null,
      categorySlug?.trim() ? this.findStoreCategoriesService.bySlug(platformId, categorySlug) : null,
    ]);
    if ((instructorSlug?.trim() && !instructor) || (categorySlug?.trim() && !category)) {
      return { success: true, message: 'تم جلب الكورسات', courses: [] };
    }

    const rows = await this.findPublishedCoursesService.execute(platformId, limit ?? 100, {
      instructor: instructor?.id ?? null,
      categories: category?.scope ?? null,
    });
    const courses = rows.map((row) => toStoreCourse(row, row.stats));
    await Promise.all([
      this.attachInstructors(platformId, rows, courses, locale),
      this.attachCategories(platformId, rows, courses, locale),
    ]);
    await this.applyTranslationsService.execute(
      String(platform._id),
      locale,
      courses.map((course, index) => this.courseTarget(String(rows[index]._id), course)),
    );

    return {
      success: true,
      message: 'تم جلب الكورسات',
      courses: await this.resolveMediaUrlsService.execute(courses),
    };
  }

  @Query(() => ApiStoreCourseResponse, { name: 'storeCourse', description: 'عام — كورس ومحتواه الجاهز' })
  async storeCourse(
    @Args('host') host: string,
    @Args('slug') slug: string,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية — فاضي = الأصل' })
    locale: string | null,
  ): Promise<ApiStoreCourseResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const { course, outline } = await this.findPublishedCourseService.execute(String(platform._id), slug);

    const stats: ApiCourseStats = {
      lessons: outline.lessons.length,
      readyLessons: outline.lessons.length,
      durationSec: outline.lessons.reduce((sum, lesson) => sum + (lesson.durationSec ?? 0), 0),
    };

    const store = toStoreCourse(course, stats);
    await Promise.all([
      this.attachInstructors(String(platform._id), [course as never], [store], locale),
      this.attachCategories(String(platform._id), [course as never], [store], locale),
    ]);
    const sections = outline.sections.map(toApiSection);
    const lessons = outline.lessons.map(toApiStoreLesson);
    await this.applyTranslationsService.execute(String(platform._id), locale, [
      this.courseTarget(String(course._id), store),
      ...sections.map((section) => ({
        key: translationKey(TranslationResourceType.COURSE_SECTION, section._id),
        target: section,
        paths: ['title'],
      })),
      ...lessons.map((lesson) => ({ key: translationKey(TranslationResourceType.LESSON, lesson._id), target: lesson, paths: ['title'] })),
    ]);

    return {
      success: true,
      message: 'تم جلب الكورس',
      course: await this.resolveMediaUrlsService.execute(store),
      sections,
      lessons,
    };
  }

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiStoreLessonResponse, {
    name: 'storeLesson',
    description: 'محتوى درس — لطالب مسجّل في المنصّة وليه رقم تليفون',
  })
  async storeLesson(
    @Args('host') _host: string,
    @Args('course') courseSlug: string,
    @Args('lesson', { type: () => ID }) lessonId: string,
    @CurrentStudent() student: StudentContext,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية — فاضي = الأصل' })
    locale: string | null,
  ): Promise<ApiStoreLessonResponse> {
    const platformAccount = await this.findPlatformAccountService.byId(student.platform, student.platformAccount);

    if (!platformAccount?.phone) {
      throw new ForbiddenException({ code: 'PHONE_REQUIRED', message: 'اكتب رقم تليفونك الأول' });
    }

    const { course, lesson } = await this.findPublishedLessonService.execute(student.platform, courseSlug, lessonId);

    const access = await this.checkCourseAccessService.execute(student.platformAccount, course, {
      preview: lesson.preview,
    });
    if (!access.allowed) {
      throw new ForbiddenException({ code: 'ACCESS_REQUIRED', message: 'هذا الكورس مغلق — يحتاج إلى اشتراك أو كود من المدرّس' });
    }

    const hasCheckpoints = lesson.kind === LessonKind.VIDEO && lesson.checkpoints?.length > 0;
    const [playback, download, passed, attachments] = await Promise.all([
      this.playbackFor(lesson, student, platformAccount.phone),
      this.downloadFor(lesson, student),
      hasCheckpoints
        ? this.findPassedCheckpointsService.execute(student.platformAccount, lesson._id)
        : new Set<string>(),
      Promise.all(
        (lesson.attachments ?? []).map((row) =>
          this.fileLink(String(row.media), lesson, student).then((link) => (link ? { ...link, id: String(row._id), name: row.title } : null)),
        ),
      ).then((rows) => rows.filter((row): row is NonNullable<typeof row> => row !== null)),
    ]);

    const store = toStoreCourse(course, { lessons: 0, readyLessons: 0, durationSec: 0 });
    const translated = { title: lesson.title, body: lesson.body ?? null };
    await this.applyTranslationsService.execute(student.platform, locale, [
      this.courseTarget(String(course._id), store),
      {
        key: translationKey(TranslationResourceType.LESSON, String(lesson._id)),
        target: translated,
        paths: TRANSLATABLE_FIELDS[TranslationResourceType.LESSON] ?? [],
      },
    ]);

    return {
      success: true,
      message: 'تم جلب الدرس',
      course: await this.resolveMediaUrlsService.execute(store),
      lesson: {
        ...toApiStoreLesson(lesson),
        title: translated.title,
        body: translated.body,
        mediaPending: lesson.kind !== LessonKind.TEXT && !playback && !download,
        playback,
        download,
        attachments,
        checkpoints: hasCheckpoints ? toApiStoreCheckpoints(lesson, passed) : [],
      },
    };
  }

  private courseTarget(id: string, target: object) {
    return {
      key: translationKey(TranslationResourceType.COURSE, id),
      target,
      paths: TRANSLATABLE_FIELDS[TranslationResourceType.COURSE] ?? [],
    };
  }

  private async playbackFor(
    lesson: { _id: unknown; kind: LessonKind; media: unknown },
    student: StudentContext,
    phone: string,
  ): Promise<ApiStorePlayback | null> {
    if (lesson.kind !== LessonKind.VIDEO || !lesson.media) return null;

    const ready = await this.openMediaStreamService
      .execute(String(lesson.media), student.platform)
      .then(() => true)
      .catch(() => false);
    if (!ready) {
      await this.ensureMediaStreamService.execute(String(lesson.media), student.platform);
      return null;
    }

    const { token, expiresAt } = this.signStreamTokenService.execute({
      m: String(lesson.media),
      l: String(lesson._id),
      p: student.platform,
      a: student.account,
      pa: student.platformAccount,
      sid: student.sessionId,
    });

    const origin = (this.config.get<string>('publicApiOrigin') ?? '').replace(/\/+$/, '');
    return {
      manifestUrl: `${origin}/${REST_API_PREFIX}/${STREAM_ROUTE}/${token}/master.m3u8`,
      expiresAt,
      watermark: phone,
    };
  }

  private async downloadFor(
    lesson: { _id: unknown; kind: LessonKind; media: unknown },
    student: StudentContext,
  ): Promise<ApiStoreDownload | null> {
    if (lesson.kind !== LessonKind.FILE || !lesson.media) return null;
    return this.fileLink(String(lesson.media), lesson, student);
  }

  private async fileLink(mediaId: string, lesson: { _id: unknown }, student: StudentContext): Promise<ApiStoreDownload | null> {
    const file = await this.openMediaFileService.execute(mediaId, student.platform).catch(() => null);
    if (!file) return null;

    const { token, expiresAt } = this.signFileTokenService.execute({
      m: mediaId,
      l: String(lesson._id),
      p: student.platform,
      a: student.account,
      pa: student.platformAccount,
      sid: student.sessionId,
    });

    const origin = (this.config.get<string>('publicApiOrigin') ?? '').replace(/\/+$/, '');
    return {
      url: `${origin}/${REST_API_PREFIX}/${FILE_ROUTE}/${token}`,
      expiresAt,
      name: file.file,
      mimetype: file.mimetype,
      sizeInBytes: file.sizeInBytes,
    };
  }

  private async attachCategories(
    platformId: string,
    rows: { _id: unknown; categories?: unknown[] }[],
    courses: ApiStoreCourse[],
    locale: string | null,
  ): Promise<void> {
    const byCourse = await this.findStoreCategoriesService.forCourses(platformId, rows);
    if (!byCourse.size) return;
    const cards = rows.map((row) =>
      (byCourse.get(String(row._id)) ?? []).map((item) => ({
        id: item.id,
        parentId: item.parent,
        name: item.name,
        shortName: item.shortName,
        slug: item.slug,
        href: item.href,
        parent: item.parentCategory
          ? { name: item.parentCategory.name, shortName: item.parentCategory.shortName, slug: item.parentCategory.slug, href: item.parentCategory.href }
          : null,
      })),
    );
    await this.translateCategoriesService.execute(platformId, locale, [
      ...cards.flat().map((card) => ({ id: card.id, target: card })),
      ...cards.flat().flatMap((card) => (card.parent && card.parentId ? [{ id: card.parentId, target: card.parent }] : [])),
    ]);
    cards.forEach((list, index) => {
      courses[index].categories = list.map(({ name, shortName, slug, href, parent }) => ({ name, shortName, slug, href, parent }));
    });
  }

  private async attachInstructors(
    platformId: string,
    rows: { _id: unknown; instructors?: unknown[] }[],
    courses: ApiStoreCourse[],
    locale: string | null,
  ): Promise<void> {
    const byCourse = await this.findStoreInstructorsService.forCourses(platformId, rows);
    const unique = new Map([...byCourse.values()].flat().map((item) => [item.id, item]));
    const [stats] = await Promise.all([
      this.findStoreInstructorsService.stats(platformId, [...unique.keys()]),
      this.translateInstructorsService.execute(platformId, locale, [...unique.values()].map((item) => ({ id: item.id, target: item }))),
    ]);
    rows.forEach((row, index) => {
      courses[index].instructors = (byCourse.get(String(row._id)) ?? []).map((item) => ({
        name: item.name,
        slug: item.slug,
        href: item.href,
        title: item.title,
        photo: item.photo,
        courses: stats.get(item.id)?.courses ?? 0,
      }));
    });
  }
}
