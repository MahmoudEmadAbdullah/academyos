import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindAllPlatformsService, FindPlatformForAdminService } from 'src/domains/platforms/admin-platforms/services';
import { FindPlatformDomainsService } from 'src/domains/platforms/platform-domains/services';
import { FindPlatformMembersService } from 'src/domains/platforms/platform-permissions/services';
import { FindPlatformLanguagesService } from 'src/domains/platforms/platform-languages/services';
import { GetPlatformMediaUsageService } from 'src/domains/media/media/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminPaginationInput } from '../../../shared/inputs/pagination.input';
import { AdminFindAllPlatformsInput } from '../inputs/platform.inputs';
import {
  AdminPlatformResponse,
  AdminPlatformsResponse,
  AdminPlatformDomainsResponse,
  AdminPlatformMembersResponse,
  AdminPlatformLanguagesResponse,
  AdminMediaUsageResponse,
} from '../models/platform.model';

import { FindCurrentSubscriptionsService } from 'src/domains/billing/admin-billing/services';
import { CountPlatformsByStatusService } from 'src/domains/platforms/admin-platforms/services';
import { ResolvedAdminScopes } from 'src/domains/users/admin-auth/admin-scopes/services';
import { CurrentAdmin } from 'src/gateways/shared/decorators';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class PlatformsQuery {
  constructor(
    private readonly service: FindAllPlatformsService,
    private readonly countPlatformsByStatusService: CountPlatformsByStatusService,
    private readonly findCurrentSubscriptionsService: FindCurrentSubscriptionsService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_READ)
  @Query(() => AdminPlatformsResponse, { name: 'platforms' })
  async platforms(@CurrentAdmin() admin: ResolvedAdminScopes, @Args('input', { nullable: true }) input?: AdminFindAllPlatformsInput) {
    const result = (await this.service.execute(input ?? {})) as { data: { _id: unknown; toObject?: (options?: object) => Record<string, unknown> }[]; pagination: unknown };

    const seesBilling = admin.isSuperAdmin || admin.scopes.includes(AdminScope.BILLING_READ);
    const [counts, subscriptions] = await Promise.all([
      this.countPlatformsByStatusService.execute(),
      seesBilling ? this.findCurrentSubscriptionsService.execute(result.data.map((platform) => String(platform._id))) : Promise.resolve(new Map()),
    ]);

    return {
      success: true,
      message: 'تم جلب المنصات',
      pagination: result.pagination,
      counts,
      data: result.data.map((platform) => ({
        ...(platform.toObject ? platform.toObject({ virtuals: true }) : platform),
        subscription: subscriptions.get(String(platform._id)) ?? null,
      })),
    };
  }
}

@Resolver()
export class PlatformQuery {
  constructor(private readonly service: FindPlatformForAdminService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_READ)
  @Query(() => AdminPlatformResponse, { name: 'platform' })
  async platform(@Args('id', { type: () => ID }) id: string) {
    const platform = await this.service.execute(id);
    return { success: true, message: 'تم جلب المنصة', platform };
  }
}

@Resolver()
export class PlatformDomainsQuery {
  constructor(private readonly service: FindPlatformDomainsService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_READ)
  @Query(() => AdminPlatformDomainsResponse, { name: 'platformDomains' })
  async platformDomains(@Args('platform', { type: () => ID }) platform: string) {
    const data = await this.service.execute(platform);
    return { success: true, message: 'تم جلب الدومينات', data };
  }
}

@Resolver()
export class PlatformMembersQuery {
  constructor(private readonly service: FindPlatformMembersService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_READ)
  @Query(() => AdminPlatformMembersResponse, { name: 'platformMembers' })
  async platformMembers(
    @Args('platform', { type: () => ID }) platform: string,
    @Args('input', { nullable: true }) input?: AdminPaginationInput,
  ) {
    const result = await this.service.execute(platform, input ?? {});
    return { success: true, message: 'تم جلب الأعضاء', ...result };
  }
}

@Resolver()
export class PlatformLanguagesQuery {
  constructor(private readonly service: FindPlatformLanguagesService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_READ)
  @Query(() => AdminPlatformLanguagesResponse, { name: 'platformLanguages' })
  async platformLanguages(@Args('platform', { type: () => ID }) platform: string) {
    const data = await this.service.execute(platform);
    return { success: true, message: 'تم جلب لغات المنصة', data };
  }
}

@Resolver()
export class PlatformMediaUsageQuery {
  constructor(private readonly service: GetPlatformMediaUsageService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_READ)
  @Query(() => AdminMediaUsageResponse, { name: 'platformMediaUsage' })
  async platformMediaUsage(@Args('platform', { type: () => ID }) platform: string) {
    const usage = await this.service.execute(platform);
    return { success: true, message: 'تم جلب استهلاك التخزين', usage };
  }
}
