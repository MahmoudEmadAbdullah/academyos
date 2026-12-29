import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformThemesModule } from '../platform-themes/platform-themes.module';
import { ThemesModule } from '../themes/themes.module';
import { ThemeReview, ThemeReviewSchema } from './schemas/theme-review.schema';
import { DeleteThemeReviewService, FindThemeReviewsService, RecomputeThemeRatingService, SaveThemeReviewService } from './services';

const services = [RecomputeThemeRatingService, SaveThemeReviewService, DeleteThemeReviewService, FindThemeReviewsService];

@Module({
  imports: [MongooseModule.forFeature([{ name: ThemeReview.name, schema: ThemeReviewSchema }]), ThemesModule, PlatformThemesModule],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class ThemeReviewsModule {}
