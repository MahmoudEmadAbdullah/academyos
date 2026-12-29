import { Module } from '@nestjs/common';
import { AdminPlatformsModule } from 'src/domains/platforms/admin-platforms/admin-platforms.module';
import { PlatformDomainsModule } from 'src/domains/platforms/platform-domains/platform-domains.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminDomainsResolver } from './domains.resolver';

@Module({
  imports: [AdminPlatformsModule, PlatformDomainsModule, GatewaySharedModule],
  providers: [AdminDomainsResolver],
})
export class AdminDomainsGatewayModule {}
