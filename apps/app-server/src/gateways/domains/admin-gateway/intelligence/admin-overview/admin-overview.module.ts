import { Module } from '@nestjs/common';
import { AdminOverviewModule } from 'src/domains/intelligence/admin-overview/admin-overview.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminOverviewResolver } from './admin-overview.resolver';

@Module({
  imports: [AdminOverviewModule, GatewaySharedModule],
  providers: [AdminOverviewResolver],
})
export class AdminOverviewGatewayModule {}
