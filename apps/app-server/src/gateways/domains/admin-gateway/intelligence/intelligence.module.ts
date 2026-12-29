import { Module } from '@nestjs/common';
import { AdminOverviewGatewayModule } from './admin-overview/admin-overview.module';
import { AdminPlatformHealthGatewayModule } from './platform-health/platform-health.module';

@Module({ imports: [AdminPlatformHealthGatewayModule, AdminOverviewGatewayModule] })
export class AdminIntelligenceDomainModule {}
