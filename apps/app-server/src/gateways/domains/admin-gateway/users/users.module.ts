import { Module } from '@nestjs/common';
import { AdminAuthGatewayModule } from './auth/auth.module';
import { AdminScopesGatewayModule } from './admin-scopes/admin-scopes.module';
import { AdminRolesGatewayModule } from './admin-roles/admin-roles.module';
import { AdminPermissionsGatewayModule } from './admin-permissions/admin-permissions.module';
import { AdminUsersListGatewayModule } from './users/users.module';
import { AdminImpersonationGatewayModule } from './impersonation/impersonation.module';

@Module({
  imports: [
    AdminAuthGatewayModule,
    AdminScopesGatewayModule,
    AdminRolesGatewayModule,
    AdminPermissionsGatewayModule,
    AdminUsersListGatewayModule,
    AdminImpersonationGatewayModule,
  ],
})
export class AdminUsersDomainModule {}
