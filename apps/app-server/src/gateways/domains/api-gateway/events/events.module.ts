import { Module } from '@nestjs/common';
import { ApiActivityModule } from './activity/activity.module';
import { ApiAnalyticsModule } from './analytics/analytics.module';
import { ApiTrackingModule } from './tracking/tracking.module';

@Module({ imports: [ApiAnalyticsModule, ApiTrackingModule, ApiActivityModule] })
export class ApiEventsDomainModule {}
