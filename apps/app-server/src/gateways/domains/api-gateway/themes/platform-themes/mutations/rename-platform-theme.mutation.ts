import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { RenamePlatformThemeService } from 'src/domains/themes/platform-themes/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiPlatformThemeResponse } from '../models/theme.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class RenamePlatformThemeMutation {
  constructor(private readonly renamePlatformThemeService: RenamePlatformThemeService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiPlatformThemeResponse, {
    name: 'renamePlatformTheme',
    description: 'تغيير اسم نسخة في مكتبة المنصّة',
  })
  async renamePlatformTheme(
    @Args('id', { type: () => ID }) id: string,
    @Args('name') name: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformThemeResponse> {
    const platformTheme = await this.renamePlatformThemeService.execute(
      String(platform._id),
      id,
      name,
    );

    return {
      success: true,
      message: 'تم تغيير الاسم',
      platformTheme: platformTheme as never,
    };
  }
}
