import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindAllAdminRolesService } from 'src/domains/users/admin-auth/admin-roles/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminFindAllRolesInput } from '../inputs';
import { AdminRolesResponse } from '../models/admin-role-responses.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class AdminRolesQuery {
  constructor(private readonly findAllAdminRolesService: FindAllAdminRolesService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ADMIN_MANAGEMENT_READ)
  @Query(() => AdminRolesResponse, { name: 'adminRoles' })
  async adminRoles(@Args('input', { nullable: true }) input?: AdminFindAllRolesInput) {
    const result = await this.findAllAdminRolesService.execute(input ?? {});
    return { success: true, message: 'تم جلب الأدوار', ...result };
  }
}
