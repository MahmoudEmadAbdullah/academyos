import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AssignAdminRoleService } from 'src/domains/users/admin-auth/admin-permissions/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminAssignRoleInput } from '../inputs';
import { AdminUserResponse } from '../models/admin-users-responses.model';
import { CurrentAdmin, CurrentUser } from 'src/gateways/shared/decorators';
import { ResolvedAdminScopes } from 'src/domains/users/admin-auth/admin-scopes/services';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class AssignAdminRoleMutation {
  constructor(private readonly assignAdminRoleService: AssignAdminRoleService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ADMIN_MANAGEMENT_WRITE)
  @Mutation(() => AdminUserResponse, { name: 'assignAdminRole', description: 'بيستبدل الدور الحالي لو موجود' })
  async assignAdminRole(
    @Args('input') input: AdminAssignRoleInput,
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
  ) {
    const user = await this.assignAdminRoleService.execute(input, { userId, ...admin });
    return { success: true, message: 'تم تعيين الدور', user };
  }
}
