import { Module } from '@nestjs/common';
import { PlatformThemesModule } from '../platform-themes/platform-themes.module';
import { ThemePagesModule } from '../theme-pages/theme-pages.module';
import { ThemesModule } from '../themes/themes.module';
import { ThemeReviewsModule } from '../theme-reviews/theme-reviews.module';
import { PreviewThemeVersionService, RemoveThemeReviewService, SetThemeCoverService, SetThemeHiddenService } from './services';

const services = [SetThemeCoverService, SetThemeHiddenService, PreviewThemeVersionService, RemoveThemeReviewService];

@Module({
  imports: [ThemesModule, PlatformThemesModule, ThemePagesModule, ThemeReviewsModule],
  providers: [...services],
  exports: [...services],
})
export class AdminThemesModule {}
