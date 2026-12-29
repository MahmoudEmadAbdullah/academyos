import { Module } from '@nestjs/common';
import { PlatformLanguagesModule } from 'src/domains/platforms/platform-languages/platform-languages.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { StorefrontCacheModule } from 'src/domains/themes/storefront-cache/storefront-cache.module';
import { PlatformLanguagesQuery } from './queries/platform-languages.query';
import {
  AddPlatformLanguageMutation,
  SetDefaultPlatformLanguageMutation,
  TogglePlatformLanguageMutation,
  RemovePlatformLanguageMutation,
} from './mutations/platform-language.mutations';

const queries = [PlatformLanguagesQuery];
const mutations = [
  AddPlatformLanguageMutation,
  SetDefaultPlatformLanguageMutation,
  TogglePlatformLanguageMutation,
  RemovePlatformLanguageMutation,
];

@Module({
  imports: [PlatformLanguagesModule, GatewaySharedModule, StorefrontCacheModule],
  providers: [...queries, ...mutations],
})
export class ApiPlatformLanguagesModule {}
