import { Args, Query, Resolver } from '@nestjs/graphql';
import {
  FindStoreOffersService,
  FindStorePlansService,
  ResolvePlatformCurrencyService,
} from 'src/domains/commerce/offers/services';
import { FindStorePaymentMethodsService } from 'src/domains/commerce/payment-installations/services';
import { getProvider } from 'src/domains/commerce/payment-providers/payment-providers.registry';
import { FindPublishedCourseService } from 'src/domains/courses/courses/services';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { ApplyTranslationsService } from 'src/domains/translations/translations/services';
import { translationKey } from 'src/domains/translations/translations/translation.util';
import { toApiOffer } from '../../offers/models/offer.mapper';
import { ApiOffer } from '../../offers/models/offer.model';
import { ApiStoreOffersResponse } from '../models/store-commerce.model';
import { TranslationResourceType } from '@academyos/enums';

@Resolver()
export class StoreOffersQuery {
  constructor(
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly findPublishedCourseService: FindPublishedCourseService,
    private readonly findStoreOffersService: FindStoreOffersService,
    private readonly findStorePlansService: FindStorePlansService,
    private readonly findStorePaymentMethodsService: FindStorePaymentMethodsService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
    private readonly applyTranslationsService: ApplyTranslationsService,
  ) {}

  @Query(() => ApiStoreOffersResponse, { name: 'storeOffers', description: 'عام — عروض الكورس وطرق الدفع المتاحة' })
  async storeOffers(
    @Args('host') host: string,
    @Args('slug') slug: string,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية — فاضي = الأصل' })
    locale: string | null,
  ): Promise<ApiStoreOffersResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const platformId = String(platform._id);
    const { course } = await this.findPublishedCourseService.execute(platformId, slug);

    const currency = await this.resolvePlatformCurrencyService.execute(platform);
    const [offers, methods] = await Promise.all([
      this.findStoreOffersService.execute(platformId, course._id as never),
      this.storeMethods(platformId, currency),
    ]);

    return { success: true, message: 'تم جلب العروض', offers: await this.translate(platformId, locale, offers.map(toApiOffer)), methods, currency };
  }

  @Query(() => ApiStoreOffersResponse, { name: 'storePlans', description: 'عام — كل باقات المنصّة المفعّلة وطرق الدفع' })
  async storePlans(
    @Args('host') host: string,
    @Args('locale', { type: () => String, nullable: true, description: 'لغة العرض لو غير الأصلية — فاضي = الأصل' })
    locale: string | null,
  ): Promise<ApiStoreOffersResponse> {
    const platform = await this.resolvePlatformByHostService.execute(host);
    const platformId = String(platform._id);
    const currency = await this.resolvePlatformCurrencyService.execute(platform);

    const [offers, methods] = await Promise.all([
      this.findStorePlansService.execute(platformId),
      this.storeMethods(platformId, currency),
    ]);

    return { success: true, message: 'تم جلب الباقات', offers: await this.translate(platformId, locale, offers.map(toApiOffer)), methods, currency };
  }

  private async translate(platformId: string, locale: string | null, offers: ApiOffer[]): Promise<ApiOffer[]> {
    const course = (item: { _id: string }) => ({ key: translationKey(TranslationResourceType.COURSE, item._id), target: item, paths: ['title'] });
    await this.applyTranslationsService.execute(platformId, locale, [
      ...offers.map((offer) => ({ key: translationKey(TranslationResourceType.OFFER, offer._id), target: offer, paths: ['title'] })),
      ...offers.flatMap((offer) => [...(offer.course ? [course(offer.course)] : []), ...offer.courses.map(course)]),
    ]);
    return offers;
  }

  private async storeMethods(platformId: string, currency: string | null) {
    const installations = await this.findStorePaymentMethodsService.execute(platformId, currency);
    return installations.map((installation) => {
      const provider = getProvider(installation.provider);
      return {
        _id: String(installation._id),
        provider: provider.key,
        kind: provider.kind,
        name: provider.name,
        label: installation.label ?? installation.settings.get('walletName') ?? null,
        tagline: provider.tagline,
        brandColor: provider.brand.color,
        brandMark: provider.brand.mark,
        logo: provider.logo,
      };
    });
  }
}
