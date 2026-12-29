import { runsBackgroundWork } from 'src/shared/config/app-role';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { EVENTS_TIMEZONE } from 'src/shared/constants';
import { AgendaService } from '../agenda.service';
import { CheckoutRecoveryJob } from '../jobs/checkout-recovery.job';
import { ExamClosingJob } from '../jobs/exam-closing.job';
import { PaperMaintenanceJob } from '../jobs/paper-maintenance.job';
import { GuardianResultsJob } from '../jobs/guardian-results.job';
import { WhatsappConnectionsJob } from '../jobs/whatsapp-connections.job';
import { GuardianMonthlyJob } from '../jobs/guardian-monthly.job';
import { GuardianDailyJob } from '../jobs/guardian-daily.job';
import { PlatformClassificationJob } from '../jobs/platform-classification.job';
import { PlatformInsightsJob } from '../jobs/platform-insights.job';
import { PracticeRemindersJob } from '../jobs/practice-reminders.job';
import { TuitionAccessJob } from '../jobs/tuition-access.job';
import { StudentRenewalRemindersJob } from '../jobs/student-renewal-reminders.job';
import { SessionRemindersJob } from '../jobs/session-reminders.job';
import { AttendanceCloseJob } from '../jobs/attendance-close.job';
import { ExamResultsReleaseJob } from '../jobs/exam-results-release.job';
import { SubscriptionRenewalsJob } from '../jobs/subscription-renewals.job';
import { CommunityModerationJob } from '../jobs/community-moderation.job';
import { BillingPaymentReconcileJob } from '../jobs/billing-payment-reconcile.job';
import { AffiliateCommissionsJob } from '../jobs/affiliate-commissions.job';
import { MarketingConversionsJob } from '../jobs/marketing-conversions.job';
import { CrmSweepJob } from '../jobs/crm-sweep.job';
import { BlogScheduledJob } from '../jobs/blog-scheduled.job';

@Injectable()
export class AgendaLoader implements OnApplicationBootstrap {
  private readonly logger = new Logger(AgendaLoader.name);

  constructor(
    private readonly agendaService: AgendaService,
    private readonly platformClassificationJob: PlatformClassificationJob,
    private readonly platformInsightsJob: PlatformInsightsJob,
    private readonly examClosingJob: ExamClosingJob,
    private readonly paperMaintenanceJob: PaperMaintenanceJob,
    private readonly guardianResultsJob: GuardianResultsJob,
    private readonly whatsappConnectionsJob: WhatsappConnectionsJob,
    private readonly guardianMonthlyJob: GuardianMonthlyJob,
    private readonly guardianDailyJob: GuardianDailyJob,
    private readonly checkoutRecoveryJob: CheckoutRecoveryJob,
    private readonly practiceRemindersJob: PracticeRemindersJob,
    private readonly tuitionAccessJob: TuitionAccessJob,
    private readonly studentRenewalRemindersJob: StudentRenewalRemindersJob,
    private readonly sessionRemindersJob: SessionRemindersJob,
    private readonly attendanceCloseJob: AttendanceCloseJob,
    private readonly examResultsReleaseJob: ExamResultsReleaseJob,
    private readonly subscriptionRenewalsJob: SubscriptionRenewalsJob,
    private readonly communityModerationJob: CommunityModerationJob,
    private readonly billingPaymentReconcileJob: BillingPaymentReconcileJob,
    private readonly affiliateCommissionsJob: AffiliateCommissionsJob,
    private readonly marketingConversionsJob: MarketingConversionsJob,
    private readonly crmSweepJob: CrmSweepJob,
    private readonly blogScheduledJob: BlogScheduledJob,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!runsBackgroundWork()) return;
    try {
      const agenda = this.agendaService.getInstance();

      this.platformClassificationJob.define(agenda);
      this.platformInsightsJob.define(agenda);
      this.examClosingJob.define(agenda);
      this.paperMaintenanceJob.define(agenda);
      this.guardianResultsJob.define(agenda);
      this.whatsappConnectionsJob.define(agenda);
      this.guardianMonthlyJob.define(agenda);
      this.guardianDailyJob.define(agenda);
      this.checkoutRecoveryJob.define(agenda);
      this.practiceRemindersJob.define(agenda);
      this.tuitionAccessJob.define(agenda);
      this.studentRenewalRemindersJob.define(agenda);
      this.sessionRemindersJob.define(agenda);
      this.attendanceCloseJob.define(agenda);
      this.examResultsReleaseJob.define(agenda);
      this.subscriptionRenewalsJob.define(agenda);
      this.communityModerationJob.define(agenda);
      this.billingPaymentReconcileJob.define(agenda);
      this.affiliateCommissionsJob.define(agenda);
      this.marketingConversionsJob.define(agenda);
      this.crmSweepJob.define(agenda);
      this.blogScheduledJob.define(agenda);

      await agenda.start();

      await agenda.every(
        PlatformClassificationJob.schedule,
        PlatformClassificationJob.jobName,
        {},
        { timezone: EVENTS_TIMEZONE, skipImmediate: true },
      );

      await agenda.every(
        PlatformInsightsJob.schedule,
        PlatformInsightsJob.jobName,
        {},
        { timezone: EVENTS_TIMEZONE, skipImmediate: true },
      );

      await agenda.every(
        PracticeRemindersJob.schedule,
        PracticeRemindersJob.jobName,
        {},
        { timezone: EVENTS_TIMEZONE, skipImmediate: true },
      );

      await agenda.every(
        StudentRenewalRemindersJob.schedule,
        StudentRenewalRemindersJob.jobName,
        {},
        { timezone: EVENTS_TIMEZONE, skipImmediate: true },
      );

      await agenda.every(TuitionAccessJob.interval, TuitionAccessJob.jobName, {}, { skipImmediate: true });
      await agenda.every(ExamClosingJob.interval, ExamClosingJob.jobName, {}, { skipImmediate: true });
      await agenda.every(PaperMaintenanceJob.interval, PaperMaintenanceJob.jobName, {}, { skipImmediate: true });
      await agenda.every(GuardianResultsJob.interval, GuardianResultsJob.jobName, {}, { skipImmediate: true });
      await agenda.every(WhatsappConnectionsJob.interval, WhatsappConnectionsJob.jobName, {}, { skipImmediate: true });
      await agenda.every(GuardianMonthlyJob.interval, GuardianMonthlyJob.jobName, {}, { skipImmediate: true });
      await agenda.every(GuardianDailyJob.interval, GuardianDailyJob.jobName, {}, { skipImmediate: true });
      await agenda.every(CheckoutRecoveryJob.interval, CheckoutRecoveryJob.jobName, {}, { skipImmediate: true });
      await agenda.every(SubscriptionRenewalsJob.interval, SubscriptionRenewalsJob.jobName, {}, { skipImmediate: true });
      await agenda.every(CommunityModerationJob.interval, CommunityModerationJob.jobName, {}, { skipImmediate: true });
      await agenda.every(SessionRemindersJob.interval, SessionRemindersJob.jobName, {}, { skipImmediate: true });
      await agenda.every(AttendanceCloseJob.interval, AttendanceCloseJob.jobName, {}, { skipImmediate: true });
      await agenda.every(ExamResultsReleaseJob.interval, ExamResultsReleaseJob.jobName, {}, { skipImmediate: true });
      await agenda.every(BillingPaymentReconcileJob.interval, BillingPaymentReconcileJob.jobName, {}, { skipImmediate: true });
      await agenda.every(AffiliateCommissionsJob.interval, AffiliateCommissionsJob.jobName, {}, { skipImmediate: true });
      await agenda.every(MarketingConversionsJob.interval, MarketingConversionsJob.jobName, {}, { skipImmediate: true });
      await agenda.every(CrmSweepJob.interval, CrmSweepJob.jobName, {}, { skipImmediate: true });
      await agenda.every(BlogScheduledJob.interval, BlogScheduledJob.jobName, {}, { skipImmediate: true });

      this.logger.log('🗓️ Agenda started — platform-classification nightly · platform-insights weekly');
    } catch (error) {
      this.logger.warn(`⚠️ Agenda مش شغّالة — المهام المجدولة واقفة · ${(error as Error).message}`);
    }
  }
}
