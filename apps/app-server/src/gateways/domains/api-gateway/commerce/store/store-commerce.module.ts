import { Module } from '@nestjs/common';
import { OrdersModule } from 'src/domains/commerce/orders/orders.module';
import { OffersModule } from 'src/domains/commerce/offers/offers.module';
import { PaymentInstallationsModule } from 'src/domains/commerce/payment-installations/payment-installations.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { AccountsModule } from 'src/domains/accounts/accounts/accounts.module';
import { PlatformsModule } from 'src/domains/platforms/platforms/platforms.module';
import { PlatformResolverModule } from 'src/domains/platforms/platform-resolver/platform-resolver.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { BlogModule } from 'src/domains/blog/blog/blog.module';
import { TranslationsModule } from 'src/domains/translations/translations/translations.module';
import { StoreOffersQuery } from './queries/store-offers.query';
import { StoreOrdersResolver } from './mutations/store-orders.resolver';

@Module({
  imports: [BlogModule, 
    OrdersModule,
    OffersModule,
    PaymentInstallationsModule,
    CoursesModule,
    PlatformAccountsModule,
    AccountsModule,
    PlatformsModule,
    PlatformResolverModule,
    GatewaySharedModule,
    TranslationsModule,
  ],
  providers: [StoreOffersQuery, StoreOrdersResolver],
})
export class ApiStoreCommerceModule {}
