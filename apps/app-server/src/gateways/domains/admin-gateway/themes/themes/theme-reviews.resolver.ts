import { UseGuards } from '@nestjs/common';
import { Args, Field, ID, Int, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformsByIdsService } from 'src/domains/platforms/admin-platforms/services';
import { RemoveThemeReviewService } from 'src/domains/themes/admin-themes/services';
import { FindThemeReviewsService, RecomputeThemeRatingService } from 'src/domains/themes/theme-reviews/services';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInfo } from '../../shared/models/pagination.model';
import { AdminScope } from '@academyos/enums';

@ObjectType('AdminThemeReviewPlatform')
export class AdminThemeReviewPlatform {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String) subdomain: string;
}

@ObjectType('AdminThemeReview')
export class AdminThemeReview {
  @Field(() => ID) _id: string;
  @Field(() => Int) rating: number;
  @Field(() => String) comment: string;
  @Field(() => AdminThemeReviewPlatform, { nullable: true, description: 'null لو المنصّة اتشالت' }) platform: AdminThemeReviewPlatform | null;
  @Field(() => Date, { nullable: true }) updatedAt: Date | null;
}

@ObjectType('AdminThemeReviewsResponse')
export class AdminThemeReviewsResponse extends BaseResponse {
  @Field(() => [AdminThemeReview]) data: AdminThemeReview[];
  @Field(() => [Int], { description: 'عدد التقييمات لكل نجمة من ١ إلى ٥' }) distribution: number[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@Resolver()
export class AdminThemeReviewsResolver {
  constructor(
    private readonly findThemeReviewsService: FindThemeReviewsService,
    private readonly recomputeThemeRatingService: RecomputeThemeRatingService,
    private readonly removeThemeReviewService: RemoveThemeReviewService,
    private readonly findPlatformsByIdsService: FindPlatformsByIdsService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_READ)
  @Query(() => AdminThemeReviewsResponse, { name: 'themeReviews', description: 'تقييمات قالب — الأحدث أولًا، مع توزيع النجوم' })
  async themeReviews(
    @Args('theme', { type: () => ID }) theme: string,
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
  ): Promise<AdminThemeReviewsResponse> {
    const [list, summary] = await Promise.all([
      this.findThemeReviewsService.execute({ themeId: theme, page: page ?? 1, limit: 10 }),
      this.recomputeThemeRatingService.summary(theme).catch(() => ({ average: 0, count: 0, distribution: [0, 0, 0, 0, 0] })),
    ]);
    const briefs = await this.findPlatformsByIdsService.execute(list.data.map((row) => row.platform));
    return {
      success: true,
      message: 'تم جلب التقييمات',
      distribution: summary.distribution,
      pagination: list.pagination,
      data: list.data.map((row) => {
        const platform = briefs.get(row.platform);
        return {
          _id: row._id,
          rating: row.rating,
          comment: row.comment,
          platform: platform ? { _id: platform._id, name: platform.name, subdomain: platform.subdomain } : null,
          updatedAt: row.updatedAt,
        };
      }),
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.THEMES_WRITE)
  @Mutation(() => BaseResponse, { name: 'removeThemeReview', description: 'حذف تقييم — المتوسط بيتعاد حسابه' })
  async removeThemeReview(@Args('id', { type: () => ID }) id: string): Promise<BaseResponse> {
    await this.removeThemeReviewService.execute(id);
    return { success: true, message: 'تم حذف التقييم' };
  }
}
