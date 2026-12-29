import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { FindPlatformOffersService, ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services';
import { OfferDocument } from 'src/domains/commerce/offers/schemas/offer.schema';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiOffersResponse } from '../models/offer.model';
import { toApiOffer } from '../models/offer.mapper';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformOffersQuery {
  constructor(
    private readonly findPlatformOffersService: FindPlatformOffersService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_OFFERS_READ)
  @Query(() => ApiOffersResponse, { name: 'platformOffers', description: 'عروض البيع — اشتراكات وكورسات' })
  async platformOffers(@CurrentPlatform() platform: PlatformDocument): Promise<ApiOffersResponse> {
    const [offers, currency] = await Promise.all([
      this.findPlatformOffersService.execute(String(platform._id)),
      this.resolvePlatformCurrencyService.execute(platform),
    ]);
    return {
      success: true,
      message: 'تم جلب العروض',
      offers: (offers as OfferDocument[]).map(toApiOffer),
      currency,
    };
  }
}
