import { Module } from '@nestjs/common';
import { AffiliatesModule } from 'src/domains/affiliates/affiliates/affiliates.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AffiliatesResolver } from './affiliates.resolver';

@Module({
  imports: [GatewaySharedModule, AffiliatesModule],
  providers: [AffiliatesResolver],
})
export class ApiAffiliatesDomainModule {}
