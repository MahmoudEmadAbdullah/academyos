import { Injectable, Logger } from '@nestjs/common';
import { PERIOD_LABEL_AR } from 'src/shared/constants';
import { SendBillingEmailService, formatEgp } from 'src/domains/billing/emails/send-billing-email.service';
import { FulfillResult } from 'src/domains/billing/payments/services';
import { FindCurrentSubscriptionService } from 'src/domains/billing/subscriptions/services';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { FindUserByIdService } from 'src/domains/users/users/services';

@Injectable()
export class AnnouncePaymentService {
  private readonly logger = new Logger(AnnouncePaymentService.name);

  constructor(
    private readonly notifyService: NotifyService,
    private readonly sendBillingEmailService: SendBillingEmailService,
    private readonly findUserByIdService: FindUserByIdService,
    private readonly findCurrentSubscriptionService: FindCurrentSubscriptionService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
  ) {}

  async execute(result: FulfillResult): Promise<void> {
    const { payment, subscribed } = result;
    if (!payment.user) return;
    if (payment.pack) return this.announcePack(result);

    const plan = await this.planOf(result).catch((error: Error) => {
      this.logger.warn(`payment ${String(payment._id)} plan lookup failed · ${error.message}`);
      return null;
    });
    this.notifyService.accountPaymentPaid(payment.user, payment, { subscribed, issue: payment.fulfillmentError }, plan);

    try {
      const user = await this.findUserByIdService.execute(String(payment.user));
      const planLine = plan ? `باقة «${plan.ar}» باشتراك ${PERIOD_LABEL_AR[plan.period as keyof typeof PERIOD_LABEL_AR] ?? ''}` : 'الباقة التي طلبتها';
      await this.sendBillingEmailService.execute({
        to: user?.email ?? '',
        subject: subscribed && plan ? `تمّ تفعيل باقة «${plan.ar}»` : 'تمّ استلام دفعتك',
        title: 'تمّ الدفع بنجاح',
        lines: [
          `استلمنا ${formatEgp(payment.totalMinor)}، وأُضيف ${formatEgp(payment.amountMinor)} إلى محفظتك.`,
          subscribed
            ? `وتمّ تفعيل ${planLine}${plan?.platform ? ` على منصّة «${plan.platform}»` : ''}${plan?.until ? ` حتى ${formatDay(plan.until)}` : ''}.`
            : payment.fulfillmentError
              ? payment.fulfillmentError
              : 'يمكنك الآن الاشتراك أو تجديد باقتك من المحفظة.',
        ],
        path: `${payment.returnPath ?? '/wallet'}?payment=${String(payment._id)}`,
        actionLabel: subscribed ? 'عرض الباقة' : 'فتح المحفظة',
      });
    } catch (error) {
      this.logger.warn(`payment ${String(payment._id)} email failed · ${(error as Error).message}`);
    }
  }

  private async announcePack(result: FulfillResult): Promise<void> {
    const { payment, packAdded } = result;
    const pack = payment.pack!;
    const platform = await this.findPlatformByIdService.execute(String(pack.platform)).catch(() => null);
    const added = packAdded > 0;
    this.notifyService.accountPaymentPaid(payment.user!, payment, { subscribed: false, issue: payment.fulfillmentError }, null, {
      ar: pack.name.ar,
      en: pack.name.en,
      amount: pack.amount,
      platform: platform?.name ?? null,
      added,
    });

    try {
      const user = await this.findUserByIdService.execute(String(payment.user));
      await this.sendBillingEmailService.execute({
        to: user?.email ?? '',
        subject: added ? `تمّت إضافة «${pack.name.ar}»` : 'تمّ استلام دفعتك',
        title: 'تمّ الدفع بنجاح',
        lines: [
          `استلمنا ${formatEgp(payment.totalMinor)}.`,
          added
            ? `وأُضيفت «${pack.name.ar}» إلى رصيد ${platform?.name ? `منصّة «${platform.name}»` : 'منصّتك'}، وهو رصيد لا ينتهي بنهاية الشهر.`
            : (payment.fulfillmentError ?? 'المبلغ محفوظ في محفظتك.'),
        ],
        path: `${payment.returnPath ?? '/wallet'}?payment=${String(payment._id)}`,
        actionLabel: added ? 'عرض الرصيد' : 'فتح المحفظة',
      });
    } catch (error) {
      this.logger.warn(`payment ${String(payment._id)} email failed · ${(error as Error).message}`);
    }
  }

  private async planOf(result: FulfillResult) {
    const { payment, subscribed } = result;
    const intent = payment.intent;
    if (!intent) return null;

    const [current, platform] = await Promise.all([
      subscribed ? this.findCurrentSubscriptionService.execute(intent.platform) : null,
      this.findPlatformByIdService.execute(String(intent.platform)).catch(() => null),
    ]);
    const made = current && String(current._id) === String(intent.subscription) ? current : null;
    const name = made?.planSnapshot?.name;
    return {
      ar: name?.ar || intent.plan,
      en: name?.en || name?.ar || intent.plan,
      period: intent.period,
      platform: platform?.name ?? null,
      until: made?.endsAt ?? null,
    };
  }
}

const formatDay = (date: Date) =>
  new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(date);
