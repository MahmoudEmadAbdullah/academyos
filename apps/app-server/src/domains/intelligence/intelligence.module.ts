import { Module } from '@nestjs/common';
import { AdminOverviewModule } from './admin-overview/admin-overview.module';
import { PlatformHealthModule } from './platform-health/platform-health.module';
import { PlatformInsightsModule } from './platform-insights/platform-insights.module';

@Module({
  imports: [PlatformHealthModule, PlatformInsightsModule, AdminOverviewModule],
  exports: [PlatformHealthModule, PlatformInsightsModule, AdminOverviewModule],
})
export class IntelligenceDomainModule {}
