import { Module } from '@nestjs/common';
import { AdminSiteModule } from 'src/domains/site/admin-site/admin-site.module';
import { SiteDomainModule } from 'src/domains/site/site.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminLegalPagesResolver } from './legal-pages.resolver';
import { AdminSiteResolver } from './site.resolver';

@Module({
  imports: [GatewaySharedModule, SiteDomainModule, AdminSiteModule],
  providers: [AdminSiteResolver, AdminLegalPagesResolver],
})
export class AdminSiteDomainModule {}
