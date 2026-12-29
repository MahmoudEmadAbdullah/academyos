import { Module } from '@nestjs/common';
import { UsersDomainModule } from './users/users.module';
import { MetadataDomainModule } from './metadata/metadata.module';
import { CdnDomainModule } from './cdn/cdn.module';
import { MediaDomainModule } from './media/media.module';
import { PlatformsDomainModule } from './platforms/platforms.module';
import { ThemesDomainModule } from './themes/themes.module';
import { AccountsDomainModule } from './accounts/accounts.module';
import { NotificationsDomainModule } from './notifications/notifications.module';
import { CoursesDomainModule } from './courses/courses.module';
import { CommerceDomainModule } from './commerce/commerce.module';
import { WebhookDomainModule } from './webhook/webhook.module';
import { NavigationDomainModule } from './navigation/navigation.module';
import { AssistantDomainModule } from './assistant/assistant.module';
import { EventsDomainModule } from './events/events.module';
import { IntelligenceDomainModule } from './intelligence/intelligence.module';
import { RetentionDomainModule } from './retention/retention.module';
import { GuardiansDomainModule } from './guardians/guardians.module';
import { AttendanceDomainModule } from './attendance/attendance.module';
import { TuitionDomainModule } from './tuition/tuition.module';
import { ProtectionDomainModule } from './protection/protection.module';
import { BillingDomainModule } from './billing/billing.module';
import { SiteDomainModule } from './site/site.module';
import { TranslationsDomainModule } from './translations/translations.module';
import { SupportDomainModule } from './support/support.module';
import { CommunityDomainModule } from './community/community.module';
import { AffiliatesDomainModule } from './affiliates/affiliates.module';
import { MarketingDomainModule } from './marketing/marketing.module';
import { BlogDomainModule } from './blog/blog.module';

@Module({
  imports: [
    MetadataDomainModule,
    UsersDomainModule,
    CdnDomainModule,
    MediaDomainModule,
    PlatformsDomainModule,
    ThemesDomainModule,
    AccountsDomainModule,
    NotificationsDomainModule,
    CoursesDomainModule,
    CommerceDomainModule,
    WebhookDomainModule,
    NavigationDomainModule,
    AssistantDomainModule,
    EventsDomainModule,
    IntelligenceDomainModule,
    RetentionDomainModule,
    GuardiansDomainModule,
    AttendanceDomainModule,
    TuitionDomainModule,
    ProtectionDomainModule,
    BillingDomainModule,
    SiteDomainModule,
    TranslationsDomainModule,
    SupportDomainModule,
    CommunityDomainModule,
    AffiliatesDomainModule,
    MarketingDomainModule,
    BlogDomainModule,
  ],
})
export class DomainsModule {}
