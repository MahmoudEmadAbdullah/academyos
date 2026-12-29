import { Module } from '@nestjs/common';
import { CouponsModule } from 'src/domains/commerce/coupons/coupons.module';
import { OffersModule } from 'src/domains/commerce/offers/offers.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { CouponsResolver } from './coupons.resolver';

@Module({
  imports: [CouponsModule, OffersModule, GatewaySharedModule],
  providers: [CouponsResolver],
})
export class ApiCouponsModule {}
