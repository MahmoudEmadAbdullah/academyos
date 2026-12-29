import { Module } from '@nestjs/common';
import { PlatformHealthModule } from 'src/domains/intelligence/platform-health/platform-health.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminPlatformHealthResolver } from './resolvers/platform-health.resolvers';

@Module({
  imports: [PlatformHealthModule, GatewaySharedModule],
  providers: [AdminPlatformHealthResolver],
})
export class AdminPlatformHealthGatewayModule {}
