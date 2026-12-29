import { Module } from '@nestjs/common';
import { PlatformsModule } from '../platforms/platforms.module';
import { PlatformDomainsModule } from '../platform-domains/platform-domains.module';
import { ResolvePlatformByHostService } from './services';

@Module({
  imports: [PlatformsModule, PlatformDomainsModule],
  providers: [ResolvePlatformByHostService],
  exports: [ResolvePlatformByHostService],
})
export class PlatformResolverModule {}
