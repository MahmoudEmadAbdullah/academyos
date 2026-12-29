import { Module } from '@nestjs/common';
import { RetentionDomainModule } from 'src/domains/retention/retention.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { RetentionResolver } from './retention.resolver';

@Module({
  imports: [RetentionDomainModule, GatewaySharedModule],
  providers: [RetentionResolver],
})
export class ApiRetentionDomainModule {}
