import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  DeleteCouponService,
  FindPlatformCouponsService,
  SaveCouponService,
} from 'src/domains/commerce/coupons/services';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequireFeature, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiCouponResponse, ApiCouponsResponse, ApiSaveCouponInput, toApiCoupon } from './coupon.models';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class CouponsResolver {
  constructor(
    private readonly findPlatformCouponsService: FindPlatformCouponsService,
    private readonly saveCouponService: SaveCouponService,
    private readonly deleteCouponService: DeleteCouponService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_OFFERS_READ)
  @Query(() => ApiCouponsResponse, { name: 'platformCoupons', description: 'كوبونات الخصم وأرقام استخدامها' })
  async platformCoupons(@CurrentPlatform() platform: PlatformDocument): Promise<ApiCouponsResponse> {
    const [coupons, currency] = await Promise.all([
      this.findPlatformCouponsService.execute(String(platform._id)),
      this.resolvePlatformCurrencyService.execute(platform),
    ]);
    return { success: true, message: 'تم جلب الكوبونات', coupons: coupons.map(toApiCoupon), currency };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_OFFERS_WRITE)
  @RequireFeature('coupons')
  @Mutation(() => ApiCouponResponse, { name: 'saveCoupon', description: 'إنشاء كوبون أو تعديله' })
  async saveCoupon(
    @Args('input') input: ApiSaveCouponInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCouponResponse> {
    const coupon = await this.saveCouponService.execute(String(platform._id), input.coupon ?? null, input);
    await coupon.populate({ path: 'offers', select: 'title', match: { deleted: false } });
    return { success: true, message: input.coupon ? 'تم حفظ الكوبون' : 'تم إنشاء الكوبون', coupon: toApiCoupon(coupon) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_OFFERS_WRITE)
  @Mutation(() => ApiCouponResponse, { name: 'deleteCoupon', description: 'الطلبات اللي اتعملت بيه بتفضل بخصمها' })
  async deleteCoupon(
    @Args('coupon', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiCouponResponse> {
    const coupon = await this.deleteCouponService.execute(String(platform._id), id);
    return { success: true, message: 'تم حذف الكوبون', coupon: toApiCoupon(coupon) };
  }
}
