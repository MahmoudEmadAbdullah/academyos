import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { DeleteAdminRoleService } from 'src/domains/users/admin-auth/admin-roles/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminDeleteRoleResponse } from '../models/admin-role-responses.model';
import { CurrentAdmin, CurrentUser } from 'src/gateways/shared/decorators';
import { ResolvedAdminScopes } from 'src/domains/users/admin-auth/admin-scopes/services';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class DeleteAdminRoleMutation {
  constructor(private readonly deleteAdminRoleService: DeleteAdminRoleService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ADMIN_MANAGEMENT_WRITE)
  @Mutation(() => AdminDeleteRoleResponse, { name: 'deleteAdminRole' })
  async deleteAdminRole(
    @Args('id', { type: () => ID }) id: string,
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
  ): Promise<AdminDeleteRoleResponse> {
    const result = await this.deleteAdminRoleService.execute(id, { userId, ...admin });
    return { success: true, message: 'تم حذف الدور', ...result };
  }
}
