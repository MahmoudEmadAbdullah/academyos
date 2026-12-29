import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { DeleteOfferService, SaveOfferService } from 'src/domains/commerce/offers/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiSaveOfferInput } from '../inputs/offer.inputs';
import { ApiOfferResponse } from '../models/offer.model';
import { toApiOffer } from '../models/offer.mapper';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class OfferMutations {
  constructor(
    private readonly saveOfferService: SaveOfferService,
    private readonly deleteOfferService: DeleteOfferService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_OFFERS_WRITE)
  @Mutation(() => ApiOfferResponse, { name: 'saveOffer', description: 'إنشاء عرض أو تعديله' })
  async saveOffer(
    @Args('input') input: ApiSaveOfferInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiOfferResponse> {
    const offer = await this.saveOfferService.execute(String(platform._id), input.offer ?? null, input);
    await offer.populate([
      { path: 'course', select: 'title slug' },
      { path: 'courses', select: 'title slug', match: { deleted: false } },
    ]);
    return { success: true, message: input.offer ? 'تم حفظ العرض' : 'تم إنشاء العرض', offer: toApiOffer(offer) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_OFFERS_WRITE)
  @Mutation(() => ApiOfferResponse, { name: 'deleteOffer', description: 'اللي اشتروه بيفضل معاهم' })
  async deleteOffer(
    @Args('offer', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiOfferResponse> {
    const offer = await this.deleteOfferService.execute(String(platform._id), id);
    return { success: true, message: 'تم حذف العرض', offer: toApiOffer(offer) };
  }
}
