import { Module } from '@nestjs/common';
import { CdnStorageModule } from 'src/domains/cdn/storage/storage.module';
import { UsersModule } from 'src/domains/users/users/users.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { BillingResolver } from './billing.resolver';
import { PaymentsResolver } from './payments.resolver';
import { WalletResolver } from './wallet.resolver';

@Module({
  imports: [GatewaySharedModule, CdnStorageModule, UsersModule],
  providers: [BillingResolver, WalletResolver, PaymentsResolver],
})
export class ApiBillingDomainModule {}
