import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { PublishPlatformThemeService } from 'src/domains/themes/platform-themes/services';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiPlatformThemeResponse } from '../models/theme.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PublishPlatformThemeMutation {
  constructor(
    private readonly publishPlatformThemeService: PublishPlatformThemeService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiPlatformThemeResponse, {
    name: 'publishPlatformTheme',
    description: 'بيخلّي النسخة دي هي المنشورة — واللي كان منشور بينزل',
  })
  async publishPlatformTheme(
    @Args('id', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformThemeResponse> {
    const platformTheme = await this.publishPlatformThemeService.execute(
      String(platform._id),
      id,
    );

    await this.purgePlatformCacheService.execute(String(platform._id));

    return {
      success: true,
      message: `«${platformTheme.name}» بقت منشورة`,
      platformTheme: platformTheme as never,
    };
  }
}
