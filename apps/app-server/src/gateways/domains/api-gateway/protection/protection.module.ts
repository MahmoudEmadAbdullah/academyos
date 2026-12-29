import { Module } from '@nestjs/common';
import { ProtectionDomainModule } from 'src/domains/protection/protection.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { LeakTraceResolver } from './leak-trace.resolver';
import { SharingAlertsResolver } from './sharing-alerts.resolver';

@Module({
  imports: [ProtectionDomainModule, GatewaySharedModule],
  providers: [LeakTraceResolver, SharingAlertsResolver],
})
export class ApiProtectionDomainModule {}
