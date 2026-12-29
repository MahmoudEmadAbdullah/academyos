import { Module } from '@nestjs/common';
import { ThemesModule } from './themes/themes.module';
import { PlatformThemesModule } from './platform-themes/platform-themes.module';
import { ThemePagesModule } from './theme-pages/theme-pages.module';
import { ThemeEditorModule } from './theme-editor/theme-editor.module';
import { RenderModule } from './render/render.module';

import { AdminThemesModule } from './admin-themes/admin-themes.module';
import { ThemeReviewsModule } from './theme-reviews/theme-reviews.module';

const modules = [
  ThemesModule,
  PlatformThemesModule,
  ThemePagesModule,
  ThemeEditorModule,
  RenderModule,
  AdminThemesModule,
  ThemeReviewsModule,
];

@Module({
  imports: [...modules],
  exports: [...modules],
})
export class ThemesDomainModule {}
