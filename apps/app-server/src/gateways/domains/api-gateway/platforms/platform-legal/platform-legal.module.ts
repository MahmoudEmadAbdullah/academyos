import { Module } from '@nestjs/common';
import { PlatformLanguagesModule } from 'src/domains/platforms/platform-languages/platform-languages.module';
import { PlatformLegalModule } from 'src/domains/platforms/platform-legal/platform-legal.module';
import { PlatformResolverModule } from 'src/domains/platforms/platform-resolver/platform-resolver.module';
import { StorefrontCacheModule } from 'src/domains/themes/storefront-cache/storefront-cache.module';
import { TranslationsModule } from 'src/domains/translations/translations/translations.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { PlatformLegalResolver } from './platform-legal.resolver';

@Module({
  imports: [PlatformLegalModule, PlatformLanguagesModule, PlatformResolverModule, StorefrontCacheModule, TranslationsModule, GatewaySharedModule],
  providers: [PlatformLegalResolver],
})
export class ApiPlatformLegalModule {}
