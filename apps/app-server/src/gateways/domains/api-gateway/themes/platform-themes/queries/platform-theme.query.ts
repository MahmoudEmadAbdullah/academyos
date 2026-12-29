import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import {
  FindActivePlatformThemeService,
  FindThemeUpdateService,
} from 'src/domains/themes/platform-themes/services';
import { FindThemeVersionByIdService } from 'src/domains/themes/themes/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiPlatformThemeResponse } from '../models/theme.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformThemeQuery {
  constructor(
    private readonly findActivePlatformThemeService: FindActivePlatformThemeService,
    private readonly findThemeVersionByIdService: FindThemeVersionByIdService,
    private readonly findThemeUpdateService: FindThemeUpdateService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_READ)
  @Query(() => ApiPlatformThemeResponse, {
    name: 'platformTheme',
    description: 'القالب المفعّل للمنصة + الـ widgets المتاحة فيه',
  })
  async platformTheme(@CurrentPlatform() platform: PlatformDocument): Promise<ApiPlatformThemeResponse> {
    const platformTheme = await this.findActivePlatformThemeService.execute(platform._id as never);

    if (!platformTheme) {
      return { success: true, message: 'لا يوجد قالب مفعّل', platformTheme: null, widgetCatalog: null };
    }

    const [version, update] = await Promise.all([
      this.findThemeVersionByIdService.execute(String(platformTheme.themeVersion)),
      this.findThemeUpdateService.execute(platformTheme).catch(() => null),
    ]);

    return {
      success: true,
      message: 'تم جلب القالب',
      platformTheme: platformTheme as never,
      widgetCatalog: version.widgetCatalog as never,
      update,
    };
  }
}
