import { Module } from '@nestjs/common';
import { PlatformInsightsModule } from 'src/domains/intelligence/platform-insights/platform-insights.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { PlatformInsightsQuery } from './queries/platform-insights.query';

@Module({
  imports: [PlatformInsightsModule, GatewaySharedModule],
  providers: [PlatformInsightsQuery],
})
export class ApiPlatformInsightsModule {}
