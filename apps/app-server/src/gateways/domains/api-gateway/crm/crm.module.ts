import { Module } from '@nestjs/common';
import { CrmModule } from 'src/domains/crm/crm/crm.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { SalesContactResolver } from './sales-contact.resolver';

@Module({
  imports: [GatewaySharedModule, CrmModule],
  providers: [SalesContactResolver],
})
export class ApiCrmDomainModule {}
