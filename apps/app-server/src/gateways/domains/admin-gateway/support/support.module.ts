import { Module } from '@nestjs/common';
import { AdminSupportModule } from 'src/domains/support/admin-support/admin-support.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminSupportResolver } from './support.resolver';

@Module({
  imports: [GatewaySharedModule, AdminSupportModule],
  providers: [AdminSupportResolver],
})
export class AdminSupportDomainModule {}
