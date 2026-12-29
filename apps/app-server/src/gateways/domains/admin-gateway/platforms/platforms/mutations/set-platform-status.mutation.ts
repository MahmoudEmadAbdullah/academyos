import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { SetPlatformStatusService } from 'src/domains/platforms/admin-platforms/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminSetPlatformStatusInput } from '../inputs/platform.inputs';
import { AdminPlatformResponse } from '../models/platform.model';

import { SetPlatformInternalService } from 'src/domains/platforms/admin-platforms/services';
import { AdminSetPlatformInternalInput } from '../inputs/platform.inputs';
import { AdminScope, PlatformStatus } from '@academyos/enums';

@Resolver()
export class SetPlatformStatusMutation {
  constructor(private readonly service: SetPlatformStatusService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_WRITE)
  @Mutation(() => AdminPlatformResponse, { name: 'setPlatformStatus' })
  async setPlatformStatus(@Args('input') input: AdminSetPlatformStatusInput) {
    const platform = await this.service.execute(input.platform, input.status);
    return {
      success: true,
      message: input.status === PlatformStatus.SUSPENDED ? 'تم تعليق المنصة' : 'تم تفعيل المنصة',
      platform,
    };
  }
}

@Resolver()
export class SetPlatformInternalMutation {
  constructor(private readonly service: SetPlatformInternalService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.PLATFORMS_WRITE)
  @Mutation(() => AdminPlatformResponse, { name: 'setPlatformInternal', description: 'علامة «منصّة داخلية» — للفرز في لوحة الإدارة' })
  async setPlatformInternal(@Args('input') input: AdminSetPlatformInternalInput) {
    const platform = await this.service.execute(input.platform, input.internal);
    return { success: true, message: input.internal ? 'تم تعليم المنصّة كداخلية' : 'تمت إزالة علامة المنصّة الداخلية', platform };
  }
}
