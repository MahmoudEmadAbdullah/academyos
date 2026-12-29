import { UseGuards } from '@nestjs/common';
import { Args, Field, Float, ID, InputType, Int, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { IsInt, IsMongoId, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { FindPlatformNamesService } from 'src/domains/platforms/platforms/services/find-platform-names.service';
import {
  DeleteThemeReviewService,
  FindThemeReviewsService,
  RecomputeThemeRatingService,
  SaveThemeReviewService,
  ThemeReviewRow,
} from 'src/domains/themes/theme-reviews/services';
import { THEME_REVIEW_COMMENT_MAX } from 'src/domains/themes/theme-reviews/utils/theme-review.util';
import { CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { PlatformAction } from '@academyos/enums';

@InputType('ApiSaveThemeReviewInput')
export class ApiSaveThemeReviewInput {
  @Field(() => ID) @IsMongoId()
  theme: string;

  @Field(() => Int, { description: 'من ١ إلى ٥' }) @IsInt() @Min(1) @Max(5)
  rating: number;

  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(THEME_REVIEW_COMMENT_MAX)
  comment?: string | null;
}

@ObjectType('ApiThemeReview')
export class ApiThemeReview {
  @Field(() => ID) _id: string;
  @Field(() => Int) rating: number;
  @Field(() => String) comment: string;
  @Field(() => String, { description: 'اسم المنصّة اللي كتبته — الاسم بس' }) platformName: string;
  @Field(() => Boolean, { description: 'تقييم منصّتك' }) mine: boolean;
  @Field(() => Date, { nullable: true }) updatedAt: Date | null;
}

@ObjectType('ApiThemeRating')
export class ApiThemeRating {
  @Field(() => Float) average: number;
  @Field(() => Int) count: number;
  @Field(() => [Int], { description: 'عدد التقييمات لكل نجمة من ١ إلى ٥' }) distribution: number[];
}

@ObjectType('ApiThemeReviewPagination')
export class ApiThemeReviewPagination {
  @Field(() => Int) page: number;
  @Field(() => Int) totalPages: number;
  @Field(() => Int) totalItems: number;
  @Field(() => Boolean) hasNext: boolean;
}

@ObjectType('ApiThemeReviewsResponse')
export class ApiThemeReviewsResponse extends BaseResponse {
  @Field(() => ApiThemeRating) rating: ApiThemeRating;
  @Field(() => [ApiThemeReview]) reviews: ApiThemeReview[];
  @Field(() => ApiThemeReviewPagination) pagination: ApiThemeReviewPagination;
  @Field(() => ApiThemeReview, { nullable: true, description: 'تقييم منصّتك للقالب — null لو لسه' }) myReview: ApiThemeReview | null;
  @Field(() => Boolean, { description: 'القالب مثبّت على منصّتك، فتقدر تقيّمه' }) canReview: boolean;
}

@ObjectType('ApiThemeReviewResponse')
export class ApiThemeReviewResponse extends BaseResponse {
  @Field(() => ApiThemeReview, { nullable: true }) review: ApiThemeReview | null;
  @Field(() => ApiThemeRating) rating: ApiThemeRating;
}

@Resolver()
export class ThemeReviewsResolver {
  constructor(
    private readonly findThemeReviewsService: FindThemeReviewsService,
    private readonly saveThemeReviewService: SaveThemeReviewService,
    private readonly deleteThemeReviewService: DeleteThemeReviewService,
    private readonly recomputeThemeRatingService: RecomputeThemeRatingService,
    private readonly findPlatformNamesService: FindPlatformNamesService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_READ)
  @Query(() => ApiThemeReviewsResponse, { name: 'themeReviews', description: 'تقييمات قالب وملخّصها، وتقييم منصّتك له' })
  async themeReviews(
    @Args('theme', { type: () => ID }) theme: string,
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiThemeReviewsResponse> {
    const platformId = String(platform._id);
    const [list, rating, mine, canReview] = await Promise.all([
      this.findThemeReviewsService.execute({ themeId: theme, page: page ?? 1, limit: 10 }),
      this.recomputeThemeRatingService.summary(theme).catch(() => ({ average: 0, count: 0, distribution: [0, 0, 0, 0, 0] })),
      this.findThemeReviewsService.ofPlatform(theme, platformId),
      this.saveThemeReviewService.hasInstalled(theme, platformId),
    ]);
    const present = await this.presenter([...list.data, ...(mine ? [mine] : [])], platformId);

    return {
      success: true,
      message: 'تم جلب التقييمات',
      rating,
      reviews: list.data.map(present),
      pagination: { page: list.pagination.page, totalPages: list.pagination.totalPages, totalItems: list.pagination.totalItems, hasNext: list.pagination.hasNext },
      myReview: mine ? present(mine) : null,
      canReview,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemeReviewResponse, { name: 'saveThemeReview', description: 'تقييم منصّتك لقالب مثبّت عندها — واحد لكل منصّة، والحفظ تاني بيعدّله' })
  async saveThemeReview(
    @Args('input') input: ApiSaveThemeReviewInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiThemeReviewResponse> {
    const platformId = String(platform._id);
    await this.saveThemeReviewService.execute({ themeId: input.theme, platformId, userId: String(userId), rating: input.rating, comment: input.comment });
    const [mine, rating] = await Promise.all([this.findThemeReviewsService.ofPlatform(input.theme, platformId), this.recomputeThemeRatingService.summary(input.theme)]);
    const present = await this.presenter(mine ? [mine] : [], platformId);
    return { success: true, message: 'تم حفظ تقييمك', review: mine ? present(mine) : null, rating };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiThemeReviewResponse, { name: 'deleteThemeReview', description: 'حذف تقييم منصّتك للقالب' })
  async deleteThemeReview(@Args('theme', { type: () => ID }) theme: string, @CurrentPlatform() platform: PlatformDocument): Promise<ApiThemeReviewResponse> {
    await this.deleteThemeReviewService.ownPlatform(theme, String(platform._id));
    return { success: true, message: 'تم حذف تقييمك', review: null, rating: await this.recomputeThemeRatingService.summary(theme) };
  }

  private async presenter(rows: ThemeReviewRow[], platformId: string) {
    const names = await this.findPlatformNamesService.execute(rows.map((row) => row.platform));
    return (row: ThemeReviewRow): ApiThemeReview => ({
      _id: row._id,
      rating: row.rating,
      comment: row.comment,
      platformName: names.get(row.platform) ?? '',
      mine: row.platform === platformId,
      updatedAt: row.updatedAt,
    });
  }
}
