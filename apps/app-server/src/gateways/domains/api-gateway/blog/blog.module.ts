import { Module } from '@nestjs/common';
import { BlogModule } from 'src/domains/blog/blog/blog.module';
import { MediaModule } from 'src/domains/media/media/media.module';
import { PlatformResolverModule } from 'src/domains/platforms/platform-resolver/platform-resolver.module';
import { RenderModule } from 'src/domains/themes/render/render.module';
import { MenusModule } from 'src/domains/navigation/menus/menus.module';
import { StorefrontCacheModule } from 'src/domains/themes/storefront-cache/storefront-cache.module';
import { TranslationsModule } from 'src/domains/translations/translations/translations.module';
import { BlogPresenterService } from 'src/gateways/shared/blog/blog-presenter.service';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { BlogResolver } from './blog.resolver';
import { StoreBlogResolver } from './store-blog.resolver';

@Module({
  imports: [GatewaySharedModule, BlogModule, MediaModule, StorefrontCacheModule, PlatformResolverModule, RenderModule, TranslationsModule, MenusModule],
  providers: [BlogPresenterService, BlogResolver, StoreBlogResolver],
})
export class ApiBlogDomainModule {}
