import { Module } from '@nestjs/common';
import { OffersModule } from './offers/offers.module';
import { CouponsModule } from './coupons/coupons.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentInstallationsModule } from './payment-installations/payment-installations.module';

@Module({
  imports: [OffersModule, CouponsModule, PaymentInstallationsModule, OrdersModule],
  exports: [OffersModule, CouponsModule, PaymentInstallationsModule, OrdersModule],
})
export class CommerceDomainModule {}
