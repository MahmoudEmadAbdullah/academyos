import { Module } from '@nestjs/common';
import { BlogModule } from 'src/domains/blog/blog/blog.module';
import { CdnStorageModule } from 'src/domains/cdn/storage/storage.module';
import { MediaModule } from 'src/domains/media/media/media.module';
import { BlogPresenterService } from 'src/gateways/shared/blog/blog-presenter.service';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { SiteCacheModule } from 'src/domains/site/site-cache/site-cache.module';
import { AdminBlogResolver } from './admin-blog.resolver';

@Module({
  imports: [GatewaySharedModule, BlogModule, MediaModule, CdnStorageModule, SiteCacheModule],
  providers: [BlogPresenterService, AdminBlogResolver],
})
export class AdminBlogDomainModule {}
