import { Module } from '@nestjs/common';
import { ThemesModule } from 'src/domains/themes/themes/themes.module';
import { PlatformThemesModule } from 'src/domains/themes/platform-themes/platform-themes.module';
import { AdminThemesModule } from 'src/domains/themes/admin-themes/admin-themes.module';
import { RenderModule } from 'src/domains/themes/render/render.module';
import { CdnStorageModule } from 'src/domains/cdn/storage/storage.module';
import { PlatformsModule } from 'src/domains/platforms/platforms/platforms.module';
import { AdminPlatformsModule } from 'src/domains/platforms/admin-platforms/admin-platforms.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { ThemeAdminMutations } from './mutations/theme-admin.mutations';
import { ThemeReviewsModule } from 'src/domains/themes/theme-reviews/theme-reviews.module';
import { AdminThemeReviewsResolver } from './theme-reviews.resolver';
import {
  ThemesQuery,
  ThemeQuery,
  ThemeVersionsQuery,
  ThemeVersionQuery,
} from './queries/themes.queries';
import {
  CreateThemeMutation,
  UpdateThemeMutation,
  CreateThemeVersionMutation,
  PublishThemeVersionMutation,
  SetDefaultThemeMutation,
  ArchiveThemeMutation,
} from './mutations/themes.mutations';

const queries = [ThemesQuery, ThemeQuery, ThemeVersionsQuery, ThemeVersionQuery];
const mutations = [
  CreateThemeMutation,
  UpdateThemeMutation,
  CreateThemeVersionMutation,
  PublishThemeVersionMutation,
  SetDefaultThemeMutation,
  ArchiveThemeMutation,
  ThemeAdminMutations,
  AdminThemeReviewsResolver,
];

@Module({
  imports: [ThemesModule, PlatformThemesModule, AdminThemesModule, ThemeReviewsModule, RenderModule, CdnStorageModule, PlatformsModule, AdminPlatformsModule, GatewaySharedModule],
  providers: [...queries, ...mutations],
})
export class AdminThemesGatewayModule {}
