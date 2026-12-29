import { Module } from '@nestjs/common';
import { PaymentInstallationsModule } from 'src/domains/commerce/payment-installations/payment-installations.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { PaymentCatalogQuery } from './queries/payment-catalog.query';
import { PaymentInstallationMutations } from './mutations/payment-installation.mutations';

@Module({
  imports: [PaymentInstallationsModule, GatewaySharedModule],
  providers: [PaymentCatalogQuery, PaymentInstallationMutations],
})
export class ApiPaymentsModule {}
