import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { ActivateThemeService } from 'src/domains/themes/platform-themes/services';
import { FindThemeVersionByIdService } from 'src/domains/themes/themes/services';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ConsumeLimit, CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiActivateThemeInput } from '../inputs/activate-theme.input';
import { ApiPlatformThemeResponse } from '../models/theme.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class ActivateThemeMutation {
  constructor(
    private readonly activateThemeService: ActivateThemeService,
    private readonly findThemeVersionByIdService: FindThemeVersionByIdService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @ConsumeLimit('theme_copies')
  @Mutation(() => ApiPlatformThemeResponse, {
    name: 'activateTheme',
    description: 'بيثبّت نسخة جديدة من القالب — غير منشورة لحد ما تنشرها',
  })
  async activateTheme(
    @Args('input') input: ApiActivateThemeInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformThemeResponse> {
    const platformTheme = await this.activateThemeService.execute({
      platform: String(platform._id),
      theme: input.theme,
      themeVersion: input.themeVersion,
      name: input.name,
    });

    if (platformTheme.isActive) {
      await this.purgePlatformCacheService.execute(String(platform._id));
    }

    const version = await this.findThemeVersionByIdService.execute(String(platformTheme.themeVersion));

    return {
      success: true,
      message: platformTheme.isActive ? 'تم تثبيت القالب ونشره' : 'تم تثبيت نسخة جديدة',
      platformTheme: platformTheme as never,
      widgetCatalog: version.widgetCatalog as never,
    };
  }
}
