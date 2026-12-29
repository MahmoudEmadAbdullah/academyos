import { Module } from '@nestjs/common';
import { OffersModule } from 'src/domains/commerce/offers/offers.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { PlatformOffersQuery } from './queries/platform-offers.query';
import { OfferMutations } from './mutations/offer.mutations';

@Module({
  imports: [OffersModule, GatewaySharedModule],
  providers: [PlatformOffersQuery, OfferMutations],
})
export class ApiOffersModule {}
