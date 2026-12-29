import { Module } from '@nestjs/common';
import { ThemesModule } from 'src/domains/themes/themes/themes.module';
import { PlatformThemesModule } from 'src/domains/themes/platform-themes/platform-themes.module';
import { ThemePagesModule } from 'src/domains/themes/theme-pages/theme-pages.module';
import { StorefrontCacheModule } from 'src/domains/themes/storefront-cache/storefront-cache.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { ThemesQuery } from './queries/themes.query';
import { PlatformThemeQuery } from './queries/platform-theme.query';
import { ThemePagesQuery } from './queries/theme-pages.query';
import { InstalledThemesQuery } from './queries/installed-themes.query';
import { ActivateThemeMutation } from './mutations/activate-theme.mutation';
import { UpgradeThemeMutation } from './mutations/upgrade-theme.mutation';
import { PublishPlatformThemeMutation } from './mutations/publish-platform-theme.mutation';
import { RenamePlatformThemeMutation } from './mutations/rename-platform-theme.mutation';
import { DeletePlatformThemeMutation } from './mutations/delete-platform-theme.mutation';
import { ThemeReviewsModule } from 'src/domains/themes/theme-reviews/theme-reviews.module';
import { ThemeReviewsResolver } from './theme-reviews.resolver';

const queries = [ThemesQuery, PlatformThemeQuery, ThemePagesQuery, InstalledThemesQuery];
const mutations = [
  ActivateThemeMutation,
  UpgradeThemeMutation,
  PublishPlatformThemeMutation,
  RenamePlatformThemeMutation,
  DeletePlatformThemeMutation,
  ThemeReviewsResolver,
];

@Module({
  imports: [
    ThemesModule,
    PlatformThemesModule,
    ThemePagesModule,
    ThemeReviewsModule,
    StorefrontCacheModule,
    GatewaySharedModule,
  ],
  providers: [...queries, ...mutations],
})
export class ApiPlatformThemesModule {}
