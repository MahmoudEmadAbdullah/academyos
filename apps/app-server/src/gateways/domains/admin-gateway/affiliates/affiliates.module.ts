import { Module } from '@nestjs/common';
import { AdminAffiliatesModule } from 'src/domains/affiliates/admin-affiliates/admin-affiliates.module';
import { AffiliatesModule } from 'src/domains/affiliates/affiliates/affiliates.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminAffiliatesResolver } from './affiliates.resolver';

@Module({
  imports: [GatewaySharedModule, AffiliatesModule, AdminAffiliatesModule],
  providers: [AdminAffiliatesResolver],
})
export class AdminAffiliatesDomainModule {}
