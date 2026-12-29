import { UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FindPublishedCourseService } from 'src/domains/courses/courses/services';
import {
  CheckReviewEligibilityService,
  DeleteCourseReviewService,
  FindCourseReviewsService,
  ModerateCourseReviewService,
  SaveCourseReviewService,
} from 'src/domains/courses/reviews/services';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { CurrentPlatform, CurrentStudent, CurrentUser, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiCourseReviewsInput, ApiSaveCourseReviewInput } from '../inputs/course-review.inputs';
import {
  ApiCourseReviewResponse,
  ApiCourseReviewsResponse,
  ApiMyCourseReviewResponse,
  ApiStoreCourseReviewsResponse,
} from '../models/course-review.model';
import { toApiCourseRating, toApiCourseReview, toPublicReview } from '../models/course-review.mapper';
import { CourseReviewStatus, PlatformAction } from '@academyos/enums';

@Resolver()
export class CourseReviewsResolver {
  constructor(
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly findPublishedCourseService: FindPublishedCourseService,
    private readonly checkReviewEligibilityService: CheckReviewEligibilityService,
    private readonly findCourseReviewsService: FindCourseReviewsService,
    private readonly saveCourseReviewService: SaveCourseReviewService,
    private readonly deleteCourseReviewService: DeleteCourseReviewService,
    private readonly moderateCourseReviewService: ModerateCourseReviewService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @Query(() => ApiStoreCourseReviewsResponse, { name: 'storeCourseReviews', description: 'عام — آراء الكورس الموافَق عليها وملخّص النجوم' })
  async storeCourseReviews(
    @Args('host') host: string,
    @Args('course', { description: 'slug الكورس' }) slug: string,
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
  ): Promise<ApiStoreCourseReviewsResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const { course } = await this.findPublishedCourseService.execute(String(platform._id), slug);
    const result = await this.findCourseReviewsService.approved(String(platform._id), course._id as never, page ?? 1);

    return {
      success: true,
      message: 'تم جلب الآراء',
      rating: toApiCourseRating(course),
      reviews: result.rows.map(toPublicReview),
      total: result.total,
      page: result.page,
      pages: result.pages,
    };
  }

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiMyCourseReviewResponse, { name: 'myCourseReview', description: 'رأي الطالب في الكورس وهل يقدر يكتب' })
  async myCourseReview(
    @Args('host') _host: string,
    @Args('course', { description: 'slug الكورس' }) slug: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiMyCourseReviewResponse> {
    const { course } = await this.findPublishedCourseService.execute(student.platform, slug);
    const [eligibility, review] = await Promise.all([
      this.checkReviewEligibilityService.execute(student.platformAccount, course),
      this.findCourseReviewsService.mine(student.platformAccount, course._id as never),
    ]);

    return {
      success: true,
      message: 'تم',
      allowed: eligibility.allowed,
      reason: eligibility.reason,
      review: review
        ? { rating: review.rating, comment: review.comment ?? '', status: review.status, updatedAt: review.updatedAt ?? new Date() }
        : null,
    };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiMyCourseReviewResponse, { name: 'saveCourseReview', description: 'الطالب بيكتب رأيه أو بيعدّله — بيرجع «قيد المراجعة»' })
  async saveCourseReview(
    @Args('input') input: ApiSaveCourseReviewInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiMyCourseReviewResponse> {
    const { course } = await this.findPublishedCourseService.execute(student.platform, input.course);
    const review = await this.saveCourseReviewService.execute({
      platform: student.platform,
      platformAccount: student.platformAccount,
      course,
      rating: input.rating,
      comment: input.comment ?? null,
    });
    await this.purgePlatformCacheService.execute(student.platform);

    return {
      success: true,
      message: 'تم إرسال تقييمك، وسيظهر بعد مراجعة المدرّس',
      allowed: true,
      reason: null,
      review: { rating: review.rating, comment: review.comment ?? '', status: review.status, updatedAt: review.updatedAt ?? new Date() },
    };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => BaseResponse, { name: 'deleteCourseReview', description: 'الطالب بيشيل رأيه' })
  async deleteCourseReview(
    @Args('host') _host: string,
    @Args('course', { description: 'slug الكورس' }) slug: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<BaseResponse> {
    const { course } = await this.findPublishedCourseService.execute(student.platform, slug);
    if (await this.deleteCourseReviewService.execute(student.platformAccount, course._id as never)) {
      await this.purgePlatformCacheService.execute(student.platform);
    }
    return { success: true, message: 'تم حذف تقييمك' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_REVIEWS_READ)
  @CourseScoped('التقييد ضمني في FindCourseReviewsService · ModerateCourseReviewService (currentStaffScope)')
  @Query(() => ApiCourseReviewsResponse, { name: 'courseReviews', description: 'آراء الطلاب في كورسات المنصّة — بكل حالاتها' })
  async courseReviews(
    @Args('input') input: ApiCourseReviewsInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCourseReviewsResponse> {
    const result = await this.findCourseReviewsService.forPlatform(String(platform._id), {
      course: input.course ?? null,
      status: input.status ?? null,
      search: input.search ?? null,
      page: input.page ?? 1,
    });
    return {
      success: true,
      message: 'تم جلب الآراء',
      reviews: result.rows.map(toApiCourseReview),
      counts: result.counts,
      rating: result.rating,
      total: result.total,
      page: result.page,
      pages: result.pages,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_REVIEWS_MODERATE)
  @CourseScoped('التقييد ضمني في FindCourseReviewsService · ModerateCourseReviewService (currentStaffScope)')
  @Mutation(() => ApiCourseReviewResponse, { name: 'moderateCourseReview', description: 'إظهار رأي في صفحة الكورس أو إخفاؤه' })
  async moderateCourseReview(
    @Args('id', { type: () => ID }) id: string,
    @Args('status', { type: () => CourseReviewStatus }) status: CourseReviewStatus,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser() user: { _id: unknown },
  ): Promise<ApiCourseReviewResponse> {
    const review = await this.moderateCourseReviewService.execute(String(platform._id), id, status, String(user._id));
    await this.purgePlatformCacheService.execute(String(platform._id));
    return {
      success: true,
      message: status === CourseReviewStatus.APPROVED ? 'سيظهر التقييم في صفحة الكورس' : 'تم إخفاء التقييم',
      review: toApiCourseReview(review),
    };
  }
}
