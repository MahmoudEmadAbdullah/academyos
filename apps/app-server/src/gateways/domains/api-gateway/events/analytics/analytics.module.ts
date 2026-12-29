import { Module } from '@nestjs/common';
import { ProgressModule } from 'src/domains/courses/progress/progress.module';
import { TuitionDomainModule } from 'src/domains/tuition/tuition.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { CoursesPerformanceQuery } from './queries/courses-performance.query';
import { PlatformAnalyticsQuery } from './queries/platform-analytics.query';

@Module({
  imports: [GatewaySharedModule, ProgressModule, TuitionDomainModule],
  providers: [PlatformAnalyticsQuery, CoursesPerformanceQuery],
})
export class ApiAnalyticsModule {}
