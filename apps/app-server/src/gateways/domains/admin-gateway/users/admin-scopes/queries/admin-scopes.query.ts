import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { FindAllAdminScopesService } from 'src/domains/users/admin-auth/admin-scopes/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopesResponse } from '../models/admin-scopes-response.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class AdminScopesQuery {
  constructor(private readonly findAllAdminScopesService: FindAllAdminScopesService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ADMIN_MANAGEMENT_READ)
  @Query(() => AdminScopesResponse, { name: 'adminScopes', description: 'كتالوج الصلاحيات لشاشة إنشاء الدور' })
  adminScopes(): AdminScopesResponse {
    return { success: true, message: 'تم جلب الصلاحيات', data: this.findAllAdminScopesService.execute() };
  }
}
