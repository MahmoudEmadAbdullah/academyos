import { Module } from '@nestjs/common';
import { AdminMarketingModule } from 'src/domains/marketing/admin-marketing/admin-marketing.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminMarketingResolver } from './marketing.resolver';

@Module({
  imports: [GatewaySharedModule, AdminMarketingModule],
  providers: [AdminMarketingResolver],
})
export class AdminMarketingDomainModule {}
