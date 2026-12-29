import { Module } from '@nestjs/common';
import { AdminCrmModule } from 'src/domains/crm/admin-crm/admin-crm.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminCrmResolver } from './crm.resolver';

@Module({
  imports: [GatewaySharedModule, AdminCrmModule],
  providers: [AdminCrmResolver],
})
export class AdminCrmDomainModule {}
