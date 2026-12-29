import { UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Query, Resolver } from '@nestjs/graphql';
import { FindThemesWithDraftPagesService } from 'src/domains/themes/theme-pages/services';
import { ListPlatformThemesService } from 'src/domains/themes/platform-themes/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { themePreviewUrl } from '../theme-preview-url';
import { ApiInstalledThemesResponse } from '../models/theme.model';
import { PlatformAction } from '@academyos/enums';

type PopulatedTheme = {
  key: string;
  name: string;
  nameEn?: string | null;
  cover?: string | null;
  coverEn?: string | null;
  preview?: unknown;
  previewImage?: string | null;
  latestVersion?: { _id: unknown; version: number; semver: string } | null;
};
type PopulatedVersion = { version: number; semver: string };

const isAutoName = (name: string, themeName: string | undefined): boolean => {
  if (!themeName) return false;
  const escaped = escapeRegex(themeName);
  return name === themeName || new RegExp(`^${escaped} \\d+$`).test(name) || new RegExp(`^معاينة — ${escaped} \\S+$`).test(name);
};

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Resolver()
export class InstalledThemesQuery {
  private readonly storefrontOrigin: string;

  constructor(
    config: ConfigService,
    private readonly listPlatformThemesService: ListPlatformThemesService,
    private readonly findThemesWithDraftPagesService: FindThemesWithDraftPagesService,
  ) {
    this.storefrontOrigin = config.get<string>('storefrontOrigin') ?? '';
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_THEME_READ)
  @Query(() => ApiInstalledThemesResponse, {
    name: 'installedThemes',
    description: 'نسخ القوالب المثبّتة على المنصّة — المنشورة أولًا',
  })
  async installedThemes(
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiInstalledThemesResponse> {
    const installed = await this.listPlatformThemesService.execute(String(platform._id));
    const draftPages = await this.findThemesWithDraftPagesService.execute(installed.map((item) => String(item._id)));

    return {
      success: true,
      message: 'تم جلب نسخ القوالب',
      data: installed.map((item) => {
        const theme = item.theme as unknown as PopulatedTheme;
        const version = item.themeVersion as unknown as PopulatedVersion;

        const latest = theme?.latestVersion ?? null;
        const outdated = latest ? latest.version > (version?.version ?? 0) : false;

        return {
          _id: String(item._id),
          scid: item.scid,
          name: item.name,
          named: !isAutoName(item.name, theme?.name),
          isActive: item.isActive,
          hasDraft: draftPages.has(String(item._id)) || item.draftDesignTokens != null || item.draftSettings != null,
          createdAt: item.createdAt as Date,
          lastPublishedAt: item.lastPublishedAt,

          themeKey: theme?.key ?? '',
          themeName: theme?.name ?? '',
          themeNameEn: theme?.nameEn || null,
          previewUrl: themePreviewUrl(theme, this.storefrontOrigin),
          previewUrlEn: themePreviewUrl(theme, this.storefrontOrigin, 'en'),

          version: version?.version ?? 0,
          semver: version?.semver ?? '',
          latestSemver: outdated ? latest!.semver : null,
        };
      }),
    };
  }
}
