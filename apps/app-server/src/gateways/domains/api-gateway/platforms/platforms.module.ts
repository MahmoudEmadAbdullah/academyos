import { Module } from '@nestjs/common';
import { ApiPlatformsModule } from './platforms/platforms.module';
import { ApiPlatformLanguagesModule } from './platform-languages/platform-languages.module';
import { ApiPlatformDomainsModule } from './platform-domains/platform-domains.module';
import { ApiPlatformTeamModule } from './platform-team/platform-team.module';
import { ApiPlatformLegalModule } from './platform-legal/platform-legal.module';
import { ApiPlatformNavCountsModule } from './nav-counts/nav-counts.module';

@Module({
  imports: [ApiPlatformsModule, ApiPlatformLanguagesModule, ApiPlatformDomainsModule, ApiPlatformTeamModule, ApiPlatformLegalModule, ApiPlatformNavCountsModule],
})
export class ApiPlatformsDomainModule {}
