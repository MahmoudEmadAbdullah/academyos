import { ManageGuardianLinksService } from 'src/domains/guardians/services';
import { TuitionCashService } from 'src/domains/tuition/tuition/services';
import { UseGuards } from '@nestjs/common';
import { Field, Int, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { SummarizePlatformOrdersService } from 'src/domains/commerce/orders/services';
import { FindCourseReviewsService } from 'src/domains/courses/reviews/services';
import { FindPaperOverviewService } from 'src/domains/exams/paper/services';
import { FindSharingAlertsService } from 'src/domains/protection/sharing/services';
import type { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { CurrentPlatform, CourseScoped } from 'src/gateways/shared/decorators';
import { CurrentPlatformAccess } from 'src/gateways/shared/decorators/current-platform.decorator';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { PlatformAction } from '@academyos/enums';

@ObjectType('ApiPlatformNavCounts')
export class ApiPlatformNavCounts {
  @Field(() => Int, { nullable: true, description: 'تحويلات مستنّية مراجعة (`payments.read`)' }) paymentsReview: number | null;
  @Field(() => Int, { nullable: true, description: 'آراء مستنّية موافقة (`reviews.read`)' }) courseReviews: number | null;
  @Field(() => Int, { nullable: true, description: 'تنبيهات مشاركة مفتوحة (`students.read`)' }) sharingAlerts: number | null;
  @Field(() => Int, { nullable: true, description: 'التصحيح الورقي المستنّي (`exams.read`)' }) paperReview: number | null;
  @Field(() => Int, { nullable: true, description: 'طلبات ربط أولياء أمور مستنّية (`platform_guardians.links`) — للإدارة بس' }) guardianRequests: number | null;
  @Field(() => Int, { nullable: true, description: 'تقفيلات خزنة مستنّية تأكيد المدير (`platform_tuition.manage`) — للإدارة بس' }) cashCloses: number | null;
}

@ObjectType('ApiPlatformNavCountsResponse')
export class ApiPlatformNavCountsResponse extends BaseResponse {
  @Field(() => ApiPlatformNavCounts) counts: ApiPlatformNavCounts;
}

@Resolver()
export class PlatformNavCountsResolver {
  constructor(
    private readonly summarizePlatformOrdersService: SummarizePlatformOrdersService,
    private readonly findCourseReviewsService: FindCourseReviewsService,
    private readonly findSharingAlertsService: FindSharingAlertsService,
    private readonly findPaperOverviewService: FindPaperOverviewService,
    private readonly manageGuardianLinksService: ManageGuardianLinksService,
    private readonly tuitionCashService: TuitionCashService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @CourseScoped('شارات الشريط — كل عدّاد بنطاق المدرّس ضمنيًّا أو `null` له')
  @Query(() => ApiPlatformNavCountsResponse, { name: 'platformNavCounts', description: 'أعداد شارات الشريط الجانبي — بقيد صلاحية كل قسم' })
  async platformNavCounts(
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiPlatformNavCountsResponse> {
    const id = String(platform._id);
    const can = (action: PlatformAction) => access.isOwner || access.actions.includes(action);
    const when = (action: PlatformAction, count: () => Promise<number>) => (can(action) ? count() : Promise.resolve(null));
    const scoped = (action: PlatformAction, count: () => Promise<number>) => (access.scope ? Promise.resolve(null) : when(action, count));

    const [paymentsReview, courseReviews, sharingAlerts, paperReview, guardianRequests, cashCloses] = await Promise.all([
      when(PlatformAction.PLATFORM_PAYMENTS_READ, () => this.summarizePlatformOrdersService.awaitingReview(id)),
      when(PlatformAction.PLATFORM_REVIEWS_READ, () => this.findCourseReviewsService.pendingCount(id)),
      scoped(PlatformAction.PLATFORM_STUDENTS_READ, () => this.findSharingAlertsService.openCount(id)),
      when(PlatformAction.PLATFORM_EXAMS_READ, () => this.findPaperOverviewService.pending(id)),
      scoped(PlatformAction.PLATFORM_GUARDIAN_LINKS, () => this.manageGuardianLinksService.pendingCount(id)),
      scoped(PlatformAction.PLATFORM_TUITION_MANAGE, () => this.tuitionCashService.pendingCount(id)),
    ]);
    return { success: true, message: 'تم جلب الأعداد', counts: { paymentsReview, courseReviews, sharingAlerts, paperReview, guardianRequests, cashCloses } };
  }
}
