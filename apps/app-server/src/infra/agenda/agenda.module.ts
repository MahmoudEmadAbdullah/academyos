import { CommunityModule } from 'src/domains/community/community/community.module';
import { CommunityModerationJob } from './jobs/community-moderation.job';
import { SessionRemindersJob } from './jobs/session-reminders.job';
import { AttendanceCloseJob } from './jobs/attendance-close.job';
import { ExamResultsReleaseJob } from './jobs/exam-results-release.job';
import { AttendanceModule } from 'src/domains/attendance/attendance/attendance.module';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { CoursesDomainModule } from 'src/domains/courses/courses.module';
import { Module } from '@nestjs/common';
import { PlatformHealthModule } from 'src/domains/intelligence/platform-health/platform-health.module';
import { PlatformInsightsModule } from 'src/domains/intelligence/platform-insights/platform-insights.module';
import { AgendaService } from './agenda.service';
import { PlatformClassificationJob } from './jobs/platform-classification.job';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { ExamClosingJob } from './jobs/exam-closing.job';
import { PaperMaintenanceJob } from './jobs/paper-maintenance.job';
import { GuardianResultsJob } from './jobs/guardian-results.job';
import { WhatsappConnectionsJob } from './jobs/whatsapp-connections.job';
import { GuardianMonthlyJob } from './jobs/guardian-monthly.job';
import { GuardianDailyJob } from './jobs/guardian-daily.job';
import { GuardiansDomainModule } from 'src/domains/guardians/guardians.module';
import { RetentionDomainModule } from 'src/domains/retention/retention.module';
import { CheckoutRecoveryJob } from './jobs/checkout-recovery.job';
import { PlatformInsightsJob } from './jobs/platform-insights.job';
import { PracticeRemindersJob } from './jobs/practice-reminders.job';
import { SubscriptionRenewalsJob } from './jobs/subscription-renewals.job';
import { PlatformsModule } from 'src/domains/platforms/platforms/platforms.module';
import { UsersModule } from 'src/domains/users/users/users.module';
import { AgendaLoader } from './loaders/agenda.loader';
import { TuitionAccessJob } from './jobs/tuition-access.job';
import { StudentRenewalRemindersJob } from './jobs/student-renewal-reminders.job';
import { TuitionModule } from 'src/domains/tuition/tuition/tuition.module';
import { BillingPaymentReconcileJob } from './jobs/billing-payment-reconcile.job';
import { BillingPaymentsWebhookModule } from 'src/domains/webhook/billing-payments/billing-payments.module';
import { AffiliatesModule } from 'src/domains/affiliates/affiliates/affiliates.module';
import { AffiliateCommissionsJob } from './jobs/affiliate-commissions.job';
import { MarketingModule } from 'src/domains/marketing/marketing/marketing.module';
import { MarketingConversionsJob } from './jobs/marketing-conversions.job';
import { CrmModule } from 'src/domains/crm/crm/crm.module';
import { CrmSweepJob } from './jobs/crm-sweep.job';
import { BlogScheduledJob } from './jobs/blog-scheduled.job';
import { BlogModule } from 'src/domains/blog/blog/blog.module';
import { SiteCacheModule } from 'src/domains/site/site-cache/site-cache.module';
import { MenusModule } from 'src/domains/navigation/menus/menus.module';
import { StorefrontCacheModule } from 'src/domains/themes/storefront-cache/storefront-cache.module';

@Module({
  imports: [AttendanceModule, TuitionModule, NotifyModule, GuardiansDomainModule, PlatformHealthModule, PlatformInsightsModule, ExamsDomainModule, CoursesDomainModule, RetentionDomainModule, PlatformsModule, UsersModule, CommunityModule, BillingPaymentsWebhookModule, AffiliatesModule, MarketingModule, CrmModule, BlogModule, StorefrontCacheModule, SiteCacheModule, MenusModule],
  providers: [AgendaService, AgendaLoader, PlatformClassificationJob, PlatformInsightsJob, ExamClosingJob, PaperMaintenanceJob, GuardianResultsJob, GuardianMonthlyJob, GuardianDailyJob, WhatsappConnectionsJob, CheckoutRecoveryJob, PracticeRemindersJob, SubscriptionRenewalsJob, SessionRemindersJob, AttendanceCloseJob, ExamResultsReleaseJob, CommunityModerationJob, BillingPaymentReconcileJob, AffiliateCommissionsJob, MarketingConversionsJob, CrmSweepJob, BlogScheduledJob, TuitionAccessJob, StudentRenewalRemindersJob],
  exports: [AgendaService],
})
export class AgendaModule {}
