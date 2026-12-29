import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { UpdatePlatformLogoService } from 'src/domains/platforms/platforms/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiPlatformResponse } from '../models/platform.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class UpdatePlatformLogoMutation {
  constructor(private readonly updatePlatformLogoService: UpdatePlatformLogoService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SETTINGS_WRITE)
  @Mutation(() => ApiPlatformResponse, { name: 'updatePlatformLogo', description: 'من مكتبة نفس المنصة — null بيشيله' })
  async updatePlatformLogo(
    @Args('media', { type: () => ID, nullable: true }) media: string | null,
    @CurrentPlatform() current: PlatformDocument,
  ) {
    const platform = await this.updatePlatformLogoService.execute(String(current._id), media ?? null);
    return { success: true, message: 'تم تحديث الشعار', platform };
  }
}
