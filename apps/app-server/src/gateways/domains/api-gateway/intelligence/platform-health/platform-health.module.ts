import { Module } from '@nestjs/common';
import { PlatformHealthModule } from 'src/domains/intelligence/platform-health/platform-health.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { PlatformHealthQuery } from './queries/platform-health.query';

@Module({
  imports: [PlatformHealthModule, GatewaySharedModule],
  providers: [PlatformHealthQuery],
})
export class ApiPlatformHealthModule {}
