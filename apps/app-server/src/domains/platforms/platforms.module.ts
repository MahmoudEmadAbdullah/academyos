import { Module } from '@nestjs/common';
import { PlatformRolesModule } from './platform-roles/platform-roles.module';
import { PlatformPermissionsModule } from './platform-permissions/platform-permissions.module';
import { PlatformLanguagesModule } from './platform-languages/platform-languages.module';
import { PlatformDomainsModule } from './platform-domains/platform-domains.module';
import { PlatformsModule } from './platforms/platforms.module';
import { AdminPlatformsModule } from './admin-platforms/admin-platforms.module';
import { PlatformResolverModule } from './platform-resolver/platform-resolver.module';
import { PlatformTeamModule } from './platform-team/platform-team.module';
import { PlatformLegalModule } from './platform-legal/platform-legal.module';

const modules = [
  PlatformRolesModule,
  PlatformPermissionsModule,
  PlatformLanguagesModule,
  PlatformDomainsModule,
  PlatformsModule,
  AdminPlatformsModule,
  PlatformResolverModule,
  PlatformTeamModule,
  PlatformLegalModule,
];

@Module({
  imports: [...modules],
  exports: [...modules],
})
export class PlatformsDomainModule {}
