import { Module } from '@nestjs/common';
import { PlatformLanguagesModule } from 'src/domains/platforms/platform-languages/platform-languages.module';
import { StorefrontCacheModule } from 'src/domains/themes/storefront-cache/storefront-cache.module';
import { AiModule } from 'src/infra/ai';
import { TranslationsModule } from '../translations/translations.module';
import {
  BuildTranslationSourcesService,
  DraftTranslationsService,
  GetTranslationItemService,
  GetTranslationOverviewService,
  SaveTranslationsService,
  TranslationLocaleService,
} from './services';

const services = [
  BuildTranslationSourcesService,
  TranslationLocaleService,
  GetTranslationOverviewService,
  GetTranslationItemService,
  SaveTranslationsService,
  DraftTranslationsService,
];

@Module({
  imports: [TranslationsModule, PlatformLanguagesModule, StorefrontCacheModule, AiModule],
  providers: services,
  exports: services,
})
export class TranslationWorkbenchModule {}
