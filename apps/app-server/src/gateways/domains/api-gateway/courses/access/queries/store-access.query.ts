import { TRANSLATABLE_FIELDS } from 'src/shared/constants';
import { ApplyTranslationsService } from 'src/domains/translations/translations/services';
import { translationKey } from 'src/domains/translations/translations/translation.util';
import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  CheckCourseAccessService,
  FindAccessibleCoursesService,
  RedeemJoinCodeService,
} from 'src/domains/courses/access/services';
import { FindPublishedCourseService } from 'src/domains/courses/courses/services';
import { ResolveMediaUrlsService } from 'src/domains/themes/render/services';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { toStoreCourse } from '../../courses/models/course.mapper';
import {
  ApiMyCoursesResponse,
  ApiRedeemJoinCodeResponse,
  ApiStoreAccessResponse,
} from '../models/access.model';
import { TranslationResourceType } from '@academyos/enums';

@Resolver()
export class StoreAccessResolver {
  constructor(
    private readonly findPublishedCourseService: FindPublishedCourseService,
    private readonly checkCourseAccessService: CheckCourseAccessService,
    private readonly findAccessibleCoursesService: FindAccessibleCoursesService,
    private readonly redeemJoinCodeService: RedeemJoinCodeService,
    private readonly resolveMediaUrlsService: ResolveMediaUrlsService,
    private readonly applyTranslationsService: ApplyTranslationsService,
  ) {}

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiStoreAccessResponse, {
    name: 'storeCourseAccess',
    description: 'الطالب يقدر يفتح الكورس ده؟ ولحد إمتى',
  })
  async storeCourseAccess(
    @Args('host') _host: string,
    @Args('slug') slug: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiStoreAccessResponse> {
    const { course } = await this.findPublishedCourseService.execute(student.platform, slug);
    const access = await this.checkCourseAccessService.execute(student.platformAccount, course);
    return { success: true, message: 'تم فحص الوصول', access };
  }

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiMyCoursesResponse, { name: 'myCourses', description: 'الكورسات المدفوعة المفتوحة للطالب' })
  async myCourses(
    @Args('host') _host: string,
    @CurrentStudent() student: StudentContext,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية — فاضي = الأصل' })
    locale: string | null,
  ): Promise<ApiMyCoursesResponse> {
    const rows = await this.findAccessibleCoursesService.execute(student.platform, student.platformAccount);
    const mapped = rows.map(({ course, endsAt }) => ({
      course: toStoreCourse(course, { lessons: 0, readyLessons: 0, durationSec: 0 }),
      endsAt,
    }));
    await this.applyTranslationsService.execute(
      student.platform,
      locale,
      mapped.map((row, index) => ({
        key: translationKey(TranslationResourceType.COURSE, String(rows[index].course._id)),
        target: row.course,
        paths: TRANSLATABLE_FIELDS[TranslationResourceType.COURSE] ?? [],
      })),
    );

    const courses = await this.resolveMediaUrlsService.execute(mapped);

    return { success: true, message: 'تم جلب كورساتك', courses };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiRedeemJoinCodeResponse, { name: 'redeemJoinCode', description: 'دخول مجموعة بكود' })
  async redeemJoinCode(
    @Args('host') _host: string,
    @Args('code') code: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiRedeemJoinCodeResponse> {
    const group = await this.redeemJoinCodeService.execute(student.platform, student.platformAccount, code);
    return { success: true, message: `أهلًا بيك في «${group.name}»`, group: group.name };
  }
}
