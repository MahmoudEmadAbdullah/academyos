import { Module } from '@nestjs/common';
import { ApiPlatformHealthModule } from './platform-health/platform-health.module';
import { ApiPlatformInsightsModule } from './platform-insights/platform-insights.module';

@Module({ imports: [ApiPlatformHealthModule, ApiPlatformInsightsModule] })
export class ApiIntelligenceDomainModule {}
