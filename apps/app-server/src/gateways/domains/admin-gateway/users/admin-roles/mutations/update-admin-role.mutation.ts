import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { UpdateAdminRoleService } from 'src/domains/users/admin-auth/admin-roles/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminUpdateRoleInput } from '../inputs';
import { AdminRoleResponse } from '../models/admin-role-responses.model';
import { CurrentAdmin, CurrentUser } from 'src/gateways/shared/decorators';
import { ResolvedAdminScopes } from 'src/domains/users/admin-auth/admin-scopes/services';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class UpdateAdminRoleMutation {
  constructor(private readonly updateAdminRoleService: UpdateAdminRoleService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ADMIN_MANAGEMENT_WRITE)
  @Mutation(() => AdminRoleResponse, { name: 'updateAdminRole', description: 'الاسم والوصف بس' })
  async updateAdminRole(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: AdminUpdateRoleInput,
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
  ) {
    const role = await this.updateAdminRoleService.execute(id, input, { userId, ...admin });
    return { success: true, message: 'تم تعديل الدور', role };
  }
}
