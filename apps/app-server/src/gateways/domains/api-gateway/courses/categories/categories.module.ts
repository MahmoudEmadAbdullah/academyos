import { Module } from '@nestjs/common';
import { CategoriesModule } from 'src/domains/courses/categories/categories.module';
import { PlatformLanguagesModule } from 'src/domains/platforms/platform-languages/platform-languages.module';
import { PlatformResolverModule } from 'src/domains/platforms/platform-resolver/platform-resolver.module';
import { RenderModule } from 'src/domains/themes/render/render.module';
import { StorefrontCacheModule } from 'src/domains/themes/storefront-cache/storefront-cache.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { CategoriesResolver } from './resolvers/categories.resolver';

@Module({
  imports: [CategoriesModule, PlatformLanguagesModule, PlatformResolverModule, RenderModule, StorefrontCacheModule, GatewaySharedModule],
  providers: [CategoriesResolver],
})
export class ApiCategoriesModule {}
