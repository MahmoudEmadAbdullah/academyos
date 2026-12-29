import { Module } from '@nestjs/common';
import { AdminHealthModule } from './health/health.module';
import { AdminUsersDomainModule } from './users/users.module';
import { AdminMetadataDomainModule } from './metadata/metadata.module';
import { AdminPlatformsDomainModule } from './platforms/platforms.module';
import { AdminThemesDomainModule } from './themes/themes.module';
import { AdminIntelligenceDomainModule } from './intelligence/intelligence.module';

import { AdminBillingDomainModule } from './billing/billing.module';
import { AdminSiteDomainModule } from './site/site.module';
import { AdminSupportDomainModule } from './support/support.module';
import { AdminCommunityDomainModule } from './community/community.module';
import { AdminBlogDomainModule } from './blog/blog.module';
import { AdminMediaDomainModule } from './media/media.module';
import { AdminAssistantDomainModule } from './assistant/assistant.module';
import { AdminAffiliatesDomainModule } from './affiliates/affiliates.module';
import { AdminMarketingDomainModule } from './marketing/marketing.module';
import { AdminCrmDomainModule } from './crm/crm.module';

@Module({
  imports: [
    AdminHealthModule,
    AdminMetadataDomainModule,
    AdminUsersDomainModule,
    AdminPlatformsDomainModule,
    AdminThemesDomainModule,
    AdminIntelligenceDomainModule,
    AdminBillingDomainModule,
    AdminSiteDomainModule,
    AdminSupportDomainModule,
    AdminCommunityDomainModule,
    AdminBlogDomainModule,
    AdminMediaDomainModule,
    AdminAssistantDomainModule,
    AdminAffiliatesDomainModule,
    AdminMarketingDomainModule,
    AdminCrmDomainModule,
  ],
})
export class AdminGatewayModule {}
