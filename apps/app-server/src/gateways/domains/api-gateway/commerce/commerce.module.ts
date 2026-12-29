import { Module } from '@nestjs/common';
import { ApiPaymentsModule } from './payments/payments.module';
import { ApiOffersModule } from './offers/offers.module';
import { ApiCouponsModule } from './coupons/coupons.module';
import { ApiOrdersModule } from './orders/orders.module';
import { ApiStoreCommerceModule } from './store/store-commerce.module';

@Module({ imports: [ApiPaymentsModule, ApiOffersModule, ApiCouponsModule, ApiOrdersModule, ApiStoreCommerceModule] })
export class ApiCommerceDomainModule {}
