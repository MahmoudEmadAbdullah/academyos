import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  FindAllPlatformHealthService,
  RunPlatformClassificationService,
} from 'src/domains/intelligence/platform-health/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminFindPlatformsHealthInput } from '../inputs/platform-health.inputs';
import {
  AdminPlatformHealth,
  AdminPlatformsHealthResponse,
  AdminRecomputeHealthResponse,
} from '../models/platform-health.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class AdminPlatformHealthResolver {
  constructor(
    private readonly findAllPlatformHealthService: FindAllPlatformHealthService,
    private readonly runPlatformClassificationService: RunPlatformClassificationService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_READ)
  @Query(() => AdminPlatformsHealthResponse, { name: 'platformsHealth' })
  async platformsHealth(
    @Args('input', { type: () => AdminFindPlatformsHealthInput, nullable: true })
    input: AdminFindPlatformsHealthInput | null,
  ): Promise<AdminPlatformsHealthResponse> {
    const result = await this.findAllPlatformHealthService.execute(input ?? {});

    return {
      success: true,
      message: 'تم جلب صحّة المنصّات',
      data: result.data.map(({ health, metrics }) => ({
        platform: (health.platform as unknown as AdminPlatformHealth['platform']) ?? null,
        stage: health.stage,
        stageVersion: health.stageVersion,
        since: health.since,
        evaluatedAt: health.evaluatedAt,
        metrics,
      })),
      pagination: result.pagination,
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_WRITE)
  @Mutation(() => AdminRecomputeHealthResponse, { name: 'recomputePlatformHealth' })
  async recomputePlatformHealth(
    @Args('platform', { type: () => ID }) platform: string,
  ): Promise<AdminRecomputeHealthResponse> {
    const run = await this.runPlatformClassificationService.execute({ platformId: platform });
    return { success: true, message: 'تم إعادة التقييم', ...run };
  }
}
