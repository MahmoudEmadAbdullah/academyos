import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { CreateAdminRoleService } from 'src/domains/users/admin-auth/admin-roles/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminCreateRoleInput } from '../inputs';
import { AdminRoleResponse } from '../models/admin-role-responses.model';
import { CurrentAdmin, CurrentUser } from 'src/gateways/shared/decorators';
import { ResolvedAdminScopes } from 'src/domains/users/admin-auth/admin-scopes/services';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class CreateAdminRoleMutation {
  constructor(private readonly createAdminRoleService: CreateAdminRoleService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ADMIN_MANAGEMENT_WRITE)
  @Mutation(() => AdminRoleResponse, { name: 'createAdminRole' })
  async createAdminRole(
    @Args('input') input: AdminCreateRoleInput,
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
  ) {
    const role = await this.createAdminRoleService.execute(input, { userId, ...admin });
    return { success: true, message: 'تم إنشاء الدور', role };
  }
}
