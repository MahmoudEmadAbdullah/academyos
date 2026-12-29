import { Module } from '@nestjs/common';
import { SiteDomainModule } from 'src/domains/site/site.module';
import { SiteResolver } from './site.resolver';

@Module({
  imports: [SiteDomainModule],
  providers: [SiteResolver],
})
export class ApiSiteDomainModule {}
