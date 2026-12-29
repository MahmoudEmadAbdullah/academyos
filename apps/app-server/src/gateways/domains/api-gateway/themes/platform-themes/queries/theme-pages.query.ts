import { NotFoundException, UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindActivePlatformThemeService } from 'src/domains/themes/platform-themes/services';
import { FindPlatformThemePagesService } from 'src/domains/themes/theme-pages/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiThemePagesResponse } from '../models/theme-page.model';
import { PlatformAction, ThemePageState } from '@academyos/enums';

@Resolver()
export class ThemePagesQuery {
  constructor(
    private readonly findActivePlatformThemeService: FindActivePlatformThemeService,
    private readonly findPlatformThemePagesService: FindPlatformThemePagesService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_READ)
  @Query(() => ApiThemePagesResponse, { name: 'themePages', description: 'صفحات القالب المفعّل' })
  async themePages(
    @CurrentPlatform() platform: PlatformDocument,
    @Args('state', { type: () => ThemePageState, nullable: true }) state?: ThemePageState,
  ): Promise<ApiThemePagesResponse> {
    const platformTheme = await this.findActivePlatformThemeService.execute(platform._id as never);
    if (!platformTheme) throw new NotFoundException('المنصة ليس لها قالب مفعّل');

    const data = await this.findPlatformThemePagesService.execute(
      platformTheme._id as never,
      state ?? ThemePageState.PUBLISHED,
    );

    return { success: true, message: 'تم جلب الصفحات', data: data as never };
  }
}
