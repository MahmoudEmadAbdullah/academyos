import { planLabel } from 'src/shared/constants/billing-constants';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import {
  SendBillingEmailService,
  formatDay,
  formatEgp,
} from 'src/domains/billing/emails/send-billing-email.service';
import {
  RenewalEvent,
  RunSubscriptionRenewalsService,
} from 'src/domains/billing/subscriptions/services';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { FindUserByIdService } from 'src/domains/users/users/services';

@Injectable()
export class SubscriptionRenewalsJob {
  static readonly jobName = 'subscription-renewals';
  static readonly interval = '1 hour';
  static readonly lockLifetime = 10 * 60 * 1000;

  private readonly logger = new Logger(SubscriptionRenewalsJob.name);

  constructor(
    private readonly runSubscriptionRenewalsService: RunSubscriptionRenewalsService,
    private readonly sendBillingEmailService: SendBillingEmailService,
    private readonly findUserByIdService: FindUserByIdService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly notifyService: NotifyService,
  ) {}

  define(agenda: Agenda): void {
    agenda.define(SubscriptionRenewalsJob.jobName, { lockLifetime: SubscriptionRenewalsJob.lockLifetime }, async () => {
      try {
        const events = await this.runSubscriptionRenewalsService.execute();
        for (const event of events) await this.notify(event).catch(() => undefined);
        if (events.length) this.logger.log(`subscription events · ${events.length}`);
      } catch (error) {
        this.logger.error(`subscription-renewals failed · ${(error as Error).message}`);
      }
    });
  }

  private async notify(event: RenewalEvent): Promise<void> {
    if (event.type === 'reminder') this.notifyService.subscriptionExpiring(event.platformId, event.endsAt, event.daysLeft, event.trial);
    if (event.type === 'renewed') this.notifyService.subscriptionRenewed(event.platformId, event.endsAt, event.amountMinor);
    if (event.type === 'expired') this.notifyService.subscriptionExpired(event.platformId, event.endsAt, event.trial, event.reason === 'insufficient');
    if (!event.payerId) return;
    const [user, platform] = await Promise.all([
      this.findUserByIdService.execute(event.payerId),
      this.findPlatformByIdService.execute(event.platformId).catch(() => null),
    ]);
    if (!user?.email || !platform) return;

    const name = platform.name;
    const path = `/platform/${platform.subdomain}/billing`;
    const plan = planLabel(event.planName);

    if (event.type === 'reminder') {
      const when = event.daysLeft <= 1 ? 'غدًا' : `بعد ${event.daysLeft} أيام`;
      await this.sendBillingEmailService.execute({
        to: user.email,
        subject: event.trial ? `تنتهي تجربة «${name}» ${when}` : `تنتهي باقة «${name}» ${when}`,
        title: event.trial ? 'تجربتك المجانية توشك على الانتهاء' : 'باقتك توشك على الانتهاء',
        lines: event.trial
          ? [
              `تنتهي الفترة التجريبية لمنصّة «${name}» في ${formatDay(event.endsAt)}.`,
              'اختر باقة قبل هذا الموعد حتى يستمرّ عملك على المنصّة دون توقّف.',
            ]
          : [
              `تنتهي باقة «${plan}» لمنصّة «${name}» في ${formatDay(event.endsAt)}.`,
              event.autoRenew
                ? `ستُجدَّد تلقائيًّا من محفظتك بمبلغ ${formatEgp(event.priceMinor)} إن كان الرصيد كافيًا.`
                : 'التجديد التلقائي متوقّف — جدّد باقتك قبل هذا الموعد حتى لا يتوقّف العمل على المنصّة.',
            ],
        path,
        actionLabel: event.trial ? 'اختيار باقة' : 'إدارة الباقة',
      });
      return;
    }

    if (event.type === 'renewed') {
      await this.sendBillingEmailService.execute({
        to: user.email,
        subject: `تمّ تجديد باقة «${name}»`,
        title: 'تمّ تجديد باقتك',
        lines: [
          `جُدّدت باقة «${plan}» لمنصّة «${name}» وخُصم ${formatEgp(event.amountMinor)} من محفظتك.`,
          ...(event.lostDomains
            ? ['الباقة الحالية لا تتضمّن كل نطاقاتك الخاصّة، فيعمل موقعك الآن على النطاق الفرعي. يمكنك استعادتها بترقية الباقة.']
            : []),
        ],
        path,
        actionLabel: 'عرض الباقة',
      });
      return;
    }

    await this.sendBillingEmailService.execute({
      to: user.email,
      subject: event.trial ? `انتهت تجربة «${name}»` : `انتهت باقة «${name}»`,
      title: 'انتهت صلاحية باقتك',
      lines: [
        event.trial
          ? `انتهت الفترة التجريبية لمنصّة «${name}».`
          : `انتهت باقة «${plan}» لمنصّة «${name}».`,
        ...(event.reason === 'insufficient' ? ['لم يكن رصيد محفظتك كافيًا لتجديدها تلقائيًّا.'] : []),
        'العمل على المنصّة متوقّف مؤقّتًا، وبياناتك محفوظة بالكامل وتعود فور الاشتراك.',
      ],
      path,
      actionLabel: 'تجديد الباقة',
    });
  }
}
