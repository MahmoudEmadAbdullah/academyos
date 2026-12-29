import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { GetPlatformHealthService } from 'src/domains/intelligence/platform-health/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiPlatformHealthResponse } from '../models/platform-health.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformHealthQuery {
  constructor(private readonly getPlatformHealthService: GetPlatformHealthService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ANALYTICS_READ)
  @Query(() => ApiPlatformHealthResponse, { name: 'platformHealth', description: 'مرحلة المنصّة وأرقامها' })
  async platformHealth(@CurrentPlatform() platform: PlatformDocument): Promise<ApiPlatformHealthResponse> {
    const view = await this.getPlatformHealthService.execute(String(platform._id));

    return {
      success: true,
      message: 'تم جلب مرحلة المنصّة',
      data: view
        ? {
            stage: view.health.stage,
            since: view.health.since,
            evaluatedAt: view.health.evaluatedAt,
            metrics: view.metrics,
          }
        : null,
    };
  }
}
