import { Module } from '@nestjs/common';
import { AdminScopesModule } from './admin-scopes/admin-scopes.module';
import { AdminRolesModule } from './admin-roles/admin-roles.module';
import { AdminPermissionsModule } from './admin-permissions/admin-permissions.module';
import { AdminLoginModule } from './admin-login/admin-login.module';
import { AdminImpersonationModule } from './admin-impersonation/admin-impersonation.module';

@Module({
  imports: [AdminScopesModule, AdminRolesModule, AdminPermissionsModule, AdminLoginModule, AdminImpersonationModule],
  exports: [AdminScopesModule, AdminRolesModule, AdminPermissionsModule, AdminLoginModule, AdminImpersonationModule],
})
export class AdminAuthModule {}
