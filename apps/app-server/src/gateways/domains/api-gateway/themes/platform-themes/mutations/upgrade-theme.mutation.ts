import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { UpgradePlatformThemeService } from 'src/domains/themes/platform-themes/services';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiUpgradeThemeResponse } from '../models/theme.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class UpgradeThemeMutation {
  constructor(
    private readonly upgradePlatformThemeService: UpgradePlatformThemeService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_WRITE)
  @Mutation(() => ApiUpgradeThemeResponse, {
    name: 'upgradeTheme',
    description: 'بينقل المنصة لنسخة أحدث من نفس القالب مع الحفاظ على محتواها',
  })
  async upgradeTheme(
    @CurrentPlatform() platform: PlatformDocument,
    @Args('version', { type: () => ID, nullable: true, description: 'الافتراضي: أحدث نسخة منشورة' })
    version?: string,
  ): Promise<ApiUpgradeThemeResponse> {
    const result = await this.upgradePlatformThemeService.execute(String(platform._id), version);

    await this.purgePlatformCacheService.execute(String(platform._id));

    const { migration } = result;
    const message = migration.dropped.length
      ? `تمت الترقية — حُذف ${migration.dropped.length} قسم غير موجود في النسخة الجديدة`
      : 'تمت الترقية بنجاح';

    return {
      success: true,
      message,
      platformTheme: result.platformTheme as never,
      fromVersion: result.fromVersion,
      toVersion: result.toVersion,
      keptSections: migration.keptSections,
      dropped: migration.dropped,
    };
  }
}
