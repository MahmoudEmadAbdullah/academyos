import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindAllAdminUsersService } from 'src/domains/users/admin-auth/admin-permissions/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminFindAllAdminUsersInput } from '../inputs';
import { AdminUsersResponse } from '../models/admin-users-responses.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class AdminUsersQuery {
  constructor(private readonly findAllAdminUsersService: FindAllAdminUsersService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ADMIN_MANAGEMENT_READ)
  @Query(() => AdminUsersResponse, { name: 'adminUsers', description: 'المستخدمون اللي عليهم دور إداري' })
  async adminUsers(@Args('input', { nullable: true }) input?: AdminFindAllAdminUsersInput) {
    const result = await this.findAllAdminUsersService.execute(input ?? {});
    return { success: true, message: 'تم جلب المشرفين', ...result };
  }
}
