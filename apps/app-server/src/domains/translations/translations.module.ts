import { Module } from '@nestjs/common';
import { TranslationsModule } from './translations/translations.module';
import { TranslationWorkbenchModule } from './translation-workbench/translation-workbench.module';

@Module({
  imports: [TranslationsModule, TranslationWorkbenchModule],
  exports: [TranslationsModule, TranslationWorkbenchModule],
})
export class TranslationsDomainModule {}
