import { UseGuards } from '@nestjs/common';
import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformInsightsService } from 'src/domains/intelligence/platform-insights/services';
import { presentInsight } from 'src/domains/intelligence/platform-insights/utils/present-insight.util';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { RequireFeature, CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiPlatformInsight, ApiPlatformInsightsResponse } from '../models/platform-insight.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformInsightsQuery {
  constructor(private readonly findPlatformInsightsService: FindPlatformInsightsService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ANALYTICS_READ)
  @RequireFeature('advanced_analytics')
  @Query(() => ApiPlatformInsightsResponse, { name: 'platformInsights', description: 'آخر تحليلات المنصّة' })
  async platformInsights(
    @Args('limit', { type: () => Int, defaultValue: 8 }) limit: number,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformInsightsResponse> {
    const insights = await this.findPlatformInsightsService.execute(String(platform._id), limit);

    return {
      success: true,
      message: 'تم جلب التحليلات',
      data: insights.map((insight) => presentInsight(insight) as ApiPlatformInsight),
    };
  }
}
