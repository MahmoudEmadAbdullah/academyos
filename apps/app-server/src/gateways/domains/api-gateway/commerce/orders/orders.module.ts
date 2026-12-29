import { Module } from '@nestjs/common';
import { OrdersModule } from 'src/domains/commerce/orders/orders.module';
import { OffersModule } from 'src/domains/commerce/offers/offers.module';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { AccountsModule } from 'src/domains/accounts/accounts/accounts.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { PlatformOrdersQuery } from './queries/platform-orders.query';
import { OrderReviewMutations } from './mutations/order-review.mutations';
import { ApiManualProofFields } from './fields/manual-proof.fields';

@Module({
  imports: [OrdersModule, OffersModule, PlatformAccountsModule, AccountsModule, GatewaySharedModule],
  providers: [PlatformOrdersQuery, OrderReviewMutations, ApiManualProofFields],
})
export class ApiOrdersModule {}
