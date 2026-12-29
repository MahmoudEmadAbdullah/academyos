import { Module } from '@nestjs/common';
import { PlatformDomainsModule } from '../platform-domains/platform-domains.module';
import { PlatformsModule } from '../platforms/platforms.module';
import {
  CountPlatformsByOwnersService,
  CountPlatformsByStatusService,
  FindAllPlatformsService,
  FindDomainsPageService,
  FindPlatformForAdminService,
  FindPlatformsByIdsService,
  SetPlatformInternalService,
  SetPlatformStatusService,
} from './services';

const services = [FindAllPlatformsService, FindPlatformForAdminService, SetPlatformStatusService, CountPlatformsByOwnersService, FindPlatformsByIdsService, CountPlatformsByStatusService, SetPlatformInternalService, FindDomainsPageService];

@Module({
  imports: [PlatformsModule, PlatformDomainsModule],
  providers: [...services],
  exports: [...services],
})
export class AdminPlatformsModule {}
