import { Query, Resolver } from '@nestjs/graphql';
import { ConfigService } from '@nestjs/config';
import { FindPublishedThemesService } from 'src/domains/themes/themes/services';
import { themePreviewUrl } from '../theme-preview-url';
import { ApiThemesResponse } from '../models/theme.model';

@Resolver()
export class ThemesQuery {
  private readonly storefrontOrigin: string;

  constructor(
    config: ConfigService,
    private readonly findPublishedThemesService: FindPublishedThemesService,
  ) {
    this.storefrontOrigin = config.get<string>('storefrontOrigin') ?? '';
  }

  @Query(() => ApiThemesResponse, { name: 'themes', description: 'معرض القوالب المتاحة' })
  async themes(): Promise<ApiThemesResponse> {
    const themes = await this.findPublishedThemesService.execute();

    return {
      success: true,
      message: 'تم جلب القوالب',
      data: themes.map((theme) => ({
        ...theme.toObject(),
        _id: String(theme._id),
        previewUrl: themePreviewUrl(theme, this.storefrontOrigin),
        previewUrlEn: themePreviewUrl(theme, this.storefrontOrigin, 'en'),
        installsCount: theme.installsCount ?? 0,
        ratingAverage: theme.ratingAverage ?? 0,
        ratingCount: theme.ratingCount ?? 0,
        tags: theme.tags ?? [],
        latestVersion: theme.latestVersion as never,
      })),
    };
  }
}
