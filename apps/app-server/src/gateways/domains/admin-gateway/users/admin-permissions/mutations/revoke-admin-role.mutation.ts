import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { RevokeAdminRoleService } from 'src/domains/users/admin-auth/admin-permissions/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminUserResponse } from '../models/admin-users-responses.model';
import { CurrentAdmin, CurrentUser } from 'src/gateways/shared/decorators';
import { ResolvedAdminScopes } from 'src/domains/users/admin-auth/admin-scopes/services';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class RevokeAdminRoleMutation {
  constructor(private readonly revokeAdminRoleService: RevokeAdminRoleService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ADMIN_MANAGEMENT_WRITE)
  @Mutation(() => AdminUserResponse, { name: 'revokeAdminRole' })
  async revokeAdminRole(
    @Args('user', { type: () => ID }) target: string,
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
  ) {
    const user = await this.revokeAdminRoleService.execute(target, { userId, ...admin });
    return { success: true, message: 'تم إزالة الدور', user };
  }
}
