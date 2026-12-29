import { Module } from '@nestjs/common';
import { TranslationWorkbenchModule } from 'src/domains/translations/translation-workbench/translation-workbench.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { TranslationsResolver } from './translations.resolver';

@Module({
  imports: [TranslationWorkbenchModule, GatewaySharedModule],
  providers: [TranslationsResolver],
})
export class ApiTranslationsDomainModule {}
