import { Module } from '@nestjs/common';
import { ApiHealthModule } from './health/health.module';
import { ApiUsersDomainModule } from './users/users.module';
import { ApiMetadataDomainModule } from './metadata/metadata.module';
import { ApiMediaDomainModule } from './media/media.module';
import { ApiPlatformsDomainModule } from './platforms/platforms.module';
import { ApiThemesDomainModule } from './themes/themes.module';
import { ApiAccountsDomainModule } from './accounts/accounts.module';
import { ApiCoursesDomainModule } from './courses/courses.module';
import { ApiCommerceDomainModule } from './commerce/commerce.module';
import { ApiNavigationDomainModule } from './navigation/navigation.module';
import { ApiAssistantDomainModule } from './assistant/assistant.module';
import { ApiEventsDomainModule } from './events/events.module';
import { ApiIntelligenceDomainModule } from './intelligence/intelligence.module';
import { ApiExamsDomainModule } from './exams/exams.module';
import { ApiRetentionDomainModule } from './retention/retention.module';
import { ApiGuardiansDomainModule } from './guardians/guardians.module';
import { ApiAttendanceDomainModule } from './attendance/attendance.module';
import { ApiTuitionDomainModule } from './tuition/tuition.module';
import { ApiAppsDomainModule } from './apps/apps.module';
import { ApiProtectionDomainModule } from './protection/protection.module';

import { ApiBillingDomainModule } from './billing/billing.module';
import { ApiSiteDomainModule } from './site/site.module';
import { ApiSupportDomainModule } from './support/support.module';
import { ApiTranslationsDomainModule } from './translations/translations.module';
import { ApiNotificationsDomainModule } from './notifications/notifications.module';
import { ApiCommunityDomainModule } from './community/community.module';
import { ApiAffiliatesDomainModule } from './affiliates/affiliates.module';
import { ApiCrmDomainModule } from './crm/crm.module';
import { ApiBlogDomainModule } from './blog/blog.module';
@Module({
  imports: [
    ApiHealthModule,
    ApiMetadataDomainModule,
    ApiUsersDomainModule,
    ApiMediaDomainModule,
    ApiPlatformsDomainModule,
    ApiThemesDomainModule,
    ApiAccountsDomainModule,
    ApiCoursesDomainModule,
    ApiCommerceDomainModule,
    ApiNavigationDomainModule,
    ApiAssistantDomainModule,
    ApiEventsDomainModule,
    ApiIntelligenceDomainModule,
    ApiExamsDomainModule,
    ApiRetentionDomainModule,
    ApiGuardiansDomainModule,
    ApiAttendanceDomainModule,
    ApiTuitionDomainModule,
    ApiAppsDomainModule,
    ApiProtectionDomainModule,
    ApiBillingDomainModule,
    ApiSiteDomainModule,
    ApiSupportDomainModule,
    ApiTranslationsDomainModule,
    ApiNotificationsDomainModule,
    ApiCommunityDomainModule,
    ApiAffiliatesDomainModule,
    ApiCrmDomainModule,
    ApiBlogDomainModule,
  ],
})
export class ApiGatewayModule {}
