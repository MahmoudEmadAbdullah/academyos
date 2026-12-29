import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindAdminRoleByIdService } from 'src/domains/users/admin-auth/admin-roles/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminRoleResponse } from '../models/admin-role-responses.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class AdminRoleQuery {
  constructor(private readonly findAdminRoleByIdService: FindAdminRoleByIdService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ADMIN_MANAGEMENT_READ)
  @Query(() => AdminRoleResponse, { name: 'adminRole' })
  async adminRole(@Args('id', { type: () => ID }) id: string) {
    const role = await this.findAdminRoleByIdService.execute(id);
    return { success: true, message: 'تم جلب الدور', role };
  }
}
