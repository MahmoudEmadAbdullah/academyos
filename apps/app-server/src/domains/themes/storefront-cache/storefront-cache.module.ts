import { Module } from '@nestjs/common';
import { PlatformsModule } from 'src/domains/platforms/platforms/platforms.module';
import { PlatformDomainsModule } from 'src/domains/platforms/platform-domains/platform-domains.module';
import { PurgePlatformCacheService, ResolvePlatformHostsService } from './services';

const services = [ResolvePlatformHostsService, PurgePlatformCacheService];

@Module({
  imports: [PlatformsModule, PlatformDomainsModule],
  providers: [...services],
  exports: [...services],
})
export class StorefrontCacheModule {}
