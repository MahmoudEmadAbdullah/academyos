import { CategoriesModule } from 'src/domains/courses/categories/categories.module';
import { Module } from '@nestjs/common';
import { InstructorsModule } from 'src/domains/courses/instructors/instructors.module';
import { PlatformResolverModule } from 'src/domains/platforms/platform-resolver/platform-resolver.module';
import { PlatformLanguagesModule } from 'src/domains/platforms/platform-languages/platform-languages.module';
import { MediaModule } from 'src/domains/media/media/media.module';
import { PlatformThemesModule } from '../platform-themes/platform-themes.module';
import { ThemePagesModule } from '../theme-pages/theme-pages.module';
import { ThemesModule } from '../themes/themes.module';
import { MenusModule } from 'src/domains/navigation/menus/menus.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { OffersModule } from 'src/domains/commerce/offers/offers.module';
import { PaymentInstallationsModule } from 'src/domains/commerce/payment-installations/payment-installations.module';
import { PlatformLegalModule } from 'src/domains/platforms/platform-legal/platform-legal.module';
import { TranslationsModule } from 'src/domains/translations/translations/translations.module';
import { BlogModule } from 'src/domains/blog/blog/blog.module';
import { ClassScheduleModule } from 'src/domains/courses/schedule/schedule.module';
import {
  PreviewTokenService,
  RenderPageService,
  ResolveMediaUrlsService,
  ResolveWidgetDataService,
  TranslateRenderedPageService,
} from './services';

const services = [
  ResolveMediaUrlsService,
  PreviewTokenService,
  RenderPageService,
  ResolveWidgetDataService,
  TranslateRenderedPageService,
];

@Module({
  imports: [
    PlatformResolverModule,
    PlatformLanguagesModule,
    MediaModule,
    PlatformThemesModule,
    ThemePagesModule,
    ThemesModule,
    MenusModule,
    CoursesModule,
    InstructorsModule,
    CategoriesModule,
    ClassScheduleModule,
    OffersModule,
    BlogModule,
    PaymentInstallationsModule,
    TranslationsModule,
    PlatformLegalModule,
  ],
  providers: [...services],
  exports: [...services],
})
export class RenderModule {}
