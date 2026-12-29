import { Module } from '@nestjs/common';
import { SessionsModule } from 'src/domains/users/auth/sessions/sessions.module';
import { AdminScopesModule } from 'src/domains/users/admin-auth/admin-scopes/admin-scopes.module';
import { GqlAuthGuard } from './guards/gql-auth.guard';
import { AdminScopeGuard } from './guards/admin-scope.guard';
import { PlatformAccessGuard } from './guards/platform-access.guard';
import { PlatformsModule } from 'src/domains/platforms/platforms/platforms.module';
import { PlatformPermissionsModule } from 'src/domains/platforms/platform-permissions/platform-permissions.module';
import { PlatformResolverModule } from 'src/domains/platforms/platform-resolver/platform-resolver.module';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { StudentAuthGuard } from './guards/student-auth.guard';
import { GuardianAuthGuard } from './guards/guardian-auth.guard';
import { SharingModule } from 'src/domains/protection/sharing/sharing.module';

@Module({
  imports: [
    SessionsModule,
    AdminScopesModule,
    PlatformsModule,
    PlatformPermissionsModule,
    PlatformResolverModule,
    PlatformAccountsModule,
    SharingModule,
  ],
  providers: [GqlAuthGuard, AdminScopeGuard, PlatformAccessGuard, StudentAuthGuard, GuardianAuthGuard],
  exports: [
    GqlAuthGuard,
    AdminScopeGuard,
    PlatformAccessGuard,
    StudentAuthGuard,
    GuardianAuthGuard,
    SessionsModule,
    PlatformResolverModule,
    PlatformAccountsModule,
    AdminScopesModule,
    PlatformsModule,
    PlatformPermissionsModule,
    SharingModule,
  ],
})
export class GatewaySharedModule {}
