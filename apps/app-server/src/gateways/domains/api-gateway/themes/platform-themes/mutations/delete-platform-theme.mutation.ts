import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { DeletePlatformThemeService } from 'src/domains/themes/platform-themes/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class DeletePlatformThemeMutation {
  constructor(private readonly deletePlatformThemeService: DeletePlatformThemeService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => BaseResponse, {
    name: 'deletePlatformTheme',
    description: 'حذف نسخة من المكتبة — المنشورة محميّة',
  })
  async deletePlatformTheme(
    @Args('id', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<BaseResponse> {
    await this.deletePlatformThemeService.execute(String(platform._id), id);

    return { success: true, message: 'تم حذف النسخة' };
  }
}
