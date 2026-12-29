import { NOTIFICATION_LINK_PATTERN, type SupportedLocale } from 'src/shared/constants';
import { NotificationType } from '@academyos/enums';

export type NotificationParams = Record<string, string | number | boolean | undefined>;

export interface RenderedNotificationText {
  title: string;
  body: string;
}

export const NOTIFICATION_PARAM_MAX = 120;

const str = (value: unknown) => (typeof value === 'string' ? value : typeof value === 'number' || typeof value === 'boolean' ? String(value) : '');
const num = (locale: SupportedLocale, value: unknown) =>
  new Intl.NumberFormat(locale === 'en' ? 'en' : 'ar-EG').format(Number(value) || 0);

const money = (locale: SupportedLocale, minor: unknown) =>
  new Intl.NumberFormat(locale === 'en' ? 'en' : 'ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 }).format((Number(minor) || 0) / 100);
const day = (locale: SupportedLocale, iso: unknown) => {
  const date = new Date(str(iso));
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale === 'en' ? 'en' : 'ar-EG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(date);
};

const PERIOD_AR: Record<string, string> = { monthly: 'شهري', quarterly: 'ربع سنوي', yearly: 'سنوي' };
const PERIOD_EN: Record<string, string> = { monthly: 'monthly', quarterly: 'quarterly', yearly: 'yearly' };

const many = (p: NotificationParams) => (Number(p.total) || 1) > 1;

type Copy = (params: NotificationParams, locale: SupportedLocale) => RenderedNotificationText;

const COMMUNITY_REASON_AR: Record<string, string> = {
  abuse: 'تتضمّن ألفاظًا مسيئة',
  spam: 'تبدو إعلانًا أو ترويجًا',
  sensitive: 'تتضمّن بيانات حسّاسة مثل رقم هاتف أو كلمة مرور',
  off_topic: 'خارج موضوع المجتمع',
  duplicate: 'مكرّرة',
  unclear: 'غير واضحة',
};
const COMMUNITY_REASON_EN: Record<string, string> = {
  abuse: 'it contains abusive language',
  spam: 'it looks like an advertisement',
  sensitive: 'it contains sensitive data such as a phone number or password',
  off_topic: 'it is off topic',
  duplicate: 'it is a duplicate',
  unclear: 'it is unclear',
};

const COPY: Record<NotificationType, { ar: Copy; en: Copy }> = {
  [NotificationType.ORDER_NEEDS_REVIEW]: {
    ar: (p) => ({ title: 'طلب بانتظار المراجعة', body: `أرسل طالب إثبات تحويل للطلب ${str(p.code)} (${str(p.title)}).` }),
    en: (p) => ({ title: 'Order awaiting review', body: `A student sent a transfer proof for order ${str(p.code)} (${str(p.title)}).` }),
  },
  [NotificationType.ORDER_PAID]: {
    ar: (p, l) =>
      many(p)
        ? { title: 'طلبات جديدة مدفوعة', body: `تم تأكيد الدفع لعدد ${num(l, p.total)} من الطلبات، آخرها ${str(p.code)} (${str(p.title)}).` }
        : { title: 'تم دفع طلب جديد', body: `تم تأكيد الدفع للطلب ${str(p.code)} (${str(p.title)}).` },
    en: (p, l) =>
      many(p)
        ? { title: 'New paid orders', body: `${num(l, p.total)} orders were paid, the latest ${str(p.code)} (${str(p.title)}).` }
        : { title: 'New order paid', body: `Payment for order ${str(p.code)} (${str(p.title)}) is confirmed.` },
  },
  [NotificationType.REVIEW_PENDING]: {
    ar: (p, l) =>
      many(p)
        ? { title: 'آراء جديدة بانتظار المراجعة', body: `عدد الآراء الجديدة: ${num(l, p.total)}، آخرها ${num(l, p.rating)} من ٥ على كورس «${str(p.course)}».` }
        : { title: 'رأي جديد بانتظار المراجعة', body: `تقييم ${num(l, p.rating)} من ٥ على كورس «${str(p.course)}».` },
    en: (p, l) =>
      many(p)
        ? { title: 'New reviews awaiting moderation', body: `${num(l, p.total)} new reviews, the latest ${num(l, p.rating)} out of 5 on “${str(p.course)}”.` }
        : { title: 'New review awaiting moderation', body: `${num(l, p.rating)} out of 5 on the course “${str(p.course)}”.` },
  },
  [NotificationType.SHARING_ALERT]: {
    ar: (p, l) =>
      many(p)
        ? { title: 'تنبيهات مشاركة حسابات', body: `استُخدمت حسابات ${num(l, p.total)} من الطلاب من أكثر من جهاز أو مدينة اليوم. يُرجى مراجعة التنبيهات.` }
        : { title: 'تنبيه مشاركة حساب', body: 'استُخدم حساب أحد الطلاب من أكثر من جهاز أو مدينة اليوم. يُرجى مراجعة التنبيه.' },
    en: (p, l) =>
      many(p)
        ? { title: 'Account sharing alerts', body: `${num(l, p.total)} students' accounts were used from more than one device or city today. Please review the alerts.` }
        : { title: 'Account sharing alert', body: "A student's account was used from more than one device or city today. Please review the alert." },
  },
  [NotificationType.ESSAYS_GRADED]: {
    ar: (p, l) => ({ title: 'تم تصحيح إجابات مقالية', body: `صُحّحت ${num(l, p.count)} إجابة آليًّا في امتحان «${str(p.exam)}». يُرجى مراجعة الدرجات.` }),
    en: (p, l) => ({ title: 'Essay answers graded', body: `${num(l, p.count)} answers were graded automatically in the exam “${str(p.exam)}”. Please review the scores.` }),
  },
  [NotificationType.WHATSAPP_BROKEN]: {
    ar: (p) => ({ title: 'انقطع ربط واتساب', body: `تعذّر الإرسال من الرقم ${str(p.phone)}، وتصل الرسائل الآن من الرقم البديل أو بالبريد. يُرجى إعادة الربط.` }),
    en: (p) => ({ title: 'WhatsApp connection lost', body: `Messages can no longer be sent from ${str(p.phone)}. They now go from the fallback number or by email. Please reconnect.` }),
  },
  [NotificationType.SUBSCRIPTION_EXPIRING]: {
    ar: (p, l) => {
      const days = Number(p.daysLeft) || 0;
      const when = days <= 1 ? 'غدًا' : `بعد ${num(l, days)} أيام`;
      return p.trial
        ? { title: 'التجربة المجانية توشك على الانتهاء', body: `تنتهي الفترة التجريبية ${when}. يُرجى اختيار باقة حتى يستمرّ العمل على المنصّة.` }
        : { title: 'الباقة توشك على الانتهاء', body: `تنتهي باقة المنصّة ${when}. يُرجى التجديد حتى لا يتوقّف العمل على المنصّة.` };
    },
    en: (p, l) => {
      const days = Number(p.daysLeft) || 0;
      const when = days <= 1 ? 'tomorrow' : `in ${num(l, days)} days`;
      return p.trial
        ? { title: 'Your free trial is ending soon', body: `The trial ends ${when}. Please choose a plan so work on the platform can continue.` }
        : { title: 'Your plan is ending soon', body: `The platform plan ends ${when}. Please renew so work on the platform does not stop.` };
    },
  },
  [NotificationType.SUBSCRIPTION_RENEWED]: {
    ar: (p, l) => ({ title: 'تم تجديد الباقة', body: `جُدّدت باقة المنصّة تلقائيًّا وخُصم ${money(l, p.amountMinor)} من محفظتك.` }),
    en: (p, l) => ({ title: 'Your plan was renewed', body: `The platform plan was renewed automatically and ${money(l, p.amountMinor)} was deducted from your wallet.` }),
  },
  [NotificationType.SUBSCRIPTION_EXPIRED]: {
    ar: (p) => ({
      title: p.trial ? 'انتهت الفترة التجريبية' : 'انتهت الباقة',
      body: `${p.insufficient ? 'لم يكن رصيد المحفظة كافيًا للتجديد. ' : ''}العمل على المنصّة متوقّف مؤقّتًا، وبياناتك محفوظة وتعود فور الاشتراك.`,
    }),
    en: (p) => ({
      title: p.trial ? 'Your free trial has ended' : 'Your plan has ended',
      body: `${p.insufficient ? 'The wallet balance was not enough to renew. ' : ''}Work on the platform is paused, and your data is kept and returns as soon as you subscribe.`,
    }),
  },
  [NotificationType.ASSISTANT_REPLY_READY]: {
    ar: (p) =>
      p.needsConfirm
        ? { title: 'أطلس بانتظار موافقتك', body: `جهّز أطلس العملية التي طلبتها${p.title ? ` في محادثة «${str(p.title)}»` : ''}، وينتظر تأكيدك للمتابعة.` }
        : { title: 'أنهى أطلس ردّه', body: `اكتمل الردّ على سؤالك${p.title ? ` في محادثة «${str(p.title)}»` : ''}. افتح المحادثة للاطّلاع عليه.` },
    en: (p) =>
      p.needsConfirm
        ? { title: 'Atlas needs your approval', body: `Atlas prepared the action you asked for${p.title ? ` in “${str(p.title)}”` : ''} and is waiting for your confirmation.` }
        : { title: 'Atlas finished its reply', body: `The reply to your question${p.title ? ` in “${str(p.title)}”` : ''} is ready. Open the conversation to read it.` },
  },
  [NotificationType.ACCOUNT_TOPUP_APPROVED]: {
    ar: (p, l) => ({
      title: 'تمت إضافة الرصيد',
      body: `أُضيف ${money(l, p.amountMinor)} إلى محفظتك.${p.subscribed ? ' وتم تفعيل الباقة التي طلبتها.' : ''}`,
    }),
    en: (p, l) => ({
      title: 'Balance added',
      body: `${money(l, p.amountMinor)} was added to your wallet.${p.subscribed ? ' The plan you requested is now active.' : ''}`,
    }),
  },
  [NotificationType.ACCOUNT_TOPUP_REJECTED]: {
    ar: (p, l) => ({ title: 'تعذّر قبول طلب الشحن', body: `لم يُقبل طلب شحن ${money(l, p.amountMinor)}. السبب: ${str(p.reason)}.` }),
    en: (p, l) => ({ title: 'Your top-up was not accepted', body: `The top-up request of ${money(l, p.amountMinor)} was not accepted. Reason: ${str(p.reason)}.` }),
  },
  [NotificationType.ACCOUNT_PAYMENT_PAID]: {
    ar: (p, l) => {
      if (p.pack) {
        const where = p.platform ? `منصّة «${str(p.platform)}»` : 'منصّتك';
        return p.packAdded
          ? {
              title: `تمّت إضافة «${str(p.pack)}»`,
              body: `أُضيفت الحزمة إلى رصيد ${where}، وهو رصيد لا ينتهي بنهاية الشهر. المبلغ المدفوع: ${money(l, p.paidMinor ?? p.amountMinor)}`,
            }
          : {
              title: 'تمّ الدفع بنجاح',
              body: `أُضيف ${money(l, p.amountMinor)} إلى محفظتك، ولم تُضَف «${str(p.pack)}».${p.issue ? ` ${str(p.issue)}` : ''}`,
            };
      }
      const plan = str(p.plan);
      const period = PERIOD_AR[str(p.period)];
      if (p.subscribed && plan) {
        const where = p.platform ? `أصبحت منصّة «${str(p.platform)}» على` : 'أصبحت منصّتك على';
        return {
          title: `تمّ تفعيل باقة «${plan}»`,
          body: `${where} باقة «${plan}»${period ? ` باشتراك ${period}` : ''}${p.until ? ` يسري حتى ${day(l, p.until)}` : ''}. المبلغ المدفوع: ${money(l, p.paidMinor ?? p.amountMinor)}`,
        };
      }
      const wanted = plan ? ` ولم تُفعَّل باقة «${plan}»${period ? ` (${period})` : ''}.` : '';
      return {
        title: 'تمّ الدفع بنجاح',
        body: `أُضيف ${money(l, p.amountMinor)} إلى محفظتك.${p.subscribed ? ' وتمّ تفعيل الباقة التي طلبتها.' : p.issue ? `${wanted} ${str(p.issue)}` : ''}`,
      };
    },
    en: (p, l) => {
      if (p.pack) {
        const where = p.platform ? `“${str(p.platform)}”` : 'your platform';
        return p.packAdded
          ? {
              title: `“${str(p.packEn) || str(p.pack)}” added`,
              body: `The pack was added to ${where}. It never expires at the end of the month. Amount paid: ${money(l, p.paidMinor ?? p.amountMinor)}.`,
            }
          : {
              title: 'Payment received',
              body: `${money(l, p.amountMinor)} was added to your wallet, but “${str(p.packEn) || str(p.pack)}” was not added — the amount is kept in your wallet.`,
            };
      }
      const plan = str(p.planEn) || str(p.plan);
      const period = PERIOD_EN[str(p.period)];
      if (p.subscribed && plan) {
        const where = p.platform ? `“${str(p.platform)}” is now` : 'Your platform is now';
        return {
          title: `${plan} plan is active`,
          body: `${where} on the ${plan} plan${period ? `, billed ${period}` : ''}${p.until ? `, valid until ${day(l, p.until)}` : ''}. Amount paid: ${money(l, p.paidMinor ?? p.amountMinor)}.`,
        };
      }
      const wanted = plan ? ` The ${plan} plan${period ? ` (${period})` : ''} was not activated —` : ' The plan was not activated —';
      return {
        title: 'Payment received',
        body: `${money(l, p.amountMinor)} was added to your wallet.${p.subscribed ? ' The plan you requested is now active.' : p.issue ? `${wanted} the amount is kept in your wallet.` : ''}`,
      };
    },
  },
  [NotificationType.COMMUNITY_ANSWERED]: {
    ar: (p, l) =>
      many(p)
        ? { title: 'إجابات جديدة في المجتمع', body: `وصلت ${num(l, p.total)} إجابات جديدة على أسئلة تتابعها، آخرها على «${str(p.title)}».` }
        : { title: 'إجابة جديدة في المجتمع', body: `أجاب أحد الأعضاء عن «${str(p.title)}».` },
    en: (p, l) =>
      many(p)
        ? { title: 'New answers in the community', body: `${num(l, p.total)} new answers on posts you follow, the latest on “${str(p.title)}”.` }
        : { title: 'New answer in the community', body: `A member answered “${str(p.title)}”.` },
  },
  [NotificationType.COMMUNITY_ACCEPTED]: {
    ar: (p) => ({ title: 'قُبلت إجابتك', body: `اختار صاحب السؤال إجابتك حلًّا لـ«${str(p.title)}». شكرًا لمساعدتك.` }),
    en: (p) => ({ title: 'Your answer was accepted', body: `The author chose your answer as the solution to “${str(p.title)}”. Thanks for helping.` }),
  },
  [NotificationType.COMMUNITY_FOLLOWED]: {
    ar: (p, l) =>
      many(p)
        ? { title: 'متابعون جدد في المجتمع', body: `بدأ ${num(l, p.total)} أعضاء في متابعتك، آخرهم ${str(p.name)}.` }
        : { title: 'متابع جديد', body: `بدأ ${str(p.name)} في متابعتك في مجتمع أكاديمي أو إس.` },
    en: (p, l) =>
      many(p)
        ? { title: 'New community followers', body: `${num(l, p.total)} members started following you, the latest ${str(p.name)}.` }
        : { title: 'New follower', body: `${str(p.name)} started following you in the AcademyOS community.` },
  },
  [NotificationType.COMMUNITY_REJECTED]: {
    ar: (p) =>
      p.kind === 'profile'
        ? { title: 'تعذّر تحديث ملفّك', body: `لم تُنشر التعديلات على ملفّك لأنها ${COMMUNITY_REASON_AR[str(p.reason)] ?? 'لا تتوافق مع إرشادات المجتمع'}. ما زال ملفّك يظهر بنسخته السابقة.` }
        : ({
      title: 'تعذّر نشر مشاركتك',
      body: `لم تُنشر مشاركتك${p.title ? ` في «${str(p.title)}»` : ''} لأنها ${COMMUNITY_REASON_AR[str(p.reason)] ?? 'لا تتوافق مع إرشادات المجتمع'}. يمكنك تعديلها أو طلب مراجعتها.`,
    }),
    en: (p) =>
      p.kind === 'profile'
        ? { title: 'Your profile could not be updated', body: `The changes to your profile were not published because ${COMMUNITY_REASON_EN[str(p.reason)] ?? 'they do not follow the community guidelines'}. Your profile still shows the previous version.` }
        : ({
      title: 'Your post could not be published',
      body: `Your contribution${p.title ? ` in “${str(p.title)}”` : ''} was not published because ${COMMUNITY_REASON_EN[str(p.reason)] ?? 'it does not follow the community guidelines'}. You can edit it or request a review.`,
    }),
  },
  [NotificationType.AFFILIATE_REFERRAL]: {
    ar: (p, l) =>
      many(p)
        ? { title: 'تسجيلات جديدة من رابطك', body: `سجّل ${num(l, p.total)} مستخدمين جدد عن طريقك. تُحتسب العمولة عند أول اشتراك مدفوع لكلٍّ منهم.` }
        : { title: 'تسجيل جديد من رابطك', body: 'سجّل مستخدم جديد عن طريقك. تُحتسب العمولة عند أول اشتراك مدفوع له.' },
    en: (p, l) =>
      many(p)
        ? { title: 'New sign-ups from your link', body: `${num(l, p.total)} new users signed up through you. Commission is earned on each one’s first paid subscription.` }
        : { title: 'New sign-up from your link', body: 'A new user signed up through you. Commission is earned on their first paid subscription.' },
  },
  [NotificationType.AFFILIATE_COMMISSION]: {
    ar: (p, l) =>
      many(p)
        ? { title: 'عمولات جديدة', body: `اشترك ${num(l, p.total)} ممن أحلتهم، آخرهم بعمولة ${money(l, p.amountMinor)}. تُتاح كل عمولة للسحب بعد ${num(l, p.holdDays)} يومًا.` }
        : { title: 'عمولة جديدة', body: `اشترك أحد من أحلتهم، وأُضيفت لك عمولة ${money(l, p.amountMinor)}. تُتاح للسحب بعد ${num(l, p.holdDays)} يومًا.` },
    en: (p, l) =>
      many(p)
        ? { title: 'New commissions', body: `${num(l, p.total)} of your referrals subscribed, the latest earning you ${money(l, p.amountMinor)}. Each commission becomes available after ${num(l, p.holdDays)} days.` }
        : { title: 'New commission', body: `One of your referrals subscribed, earning you ${money(l, p.amountMinor)}. It becomes available after ${num(l, p.holdDays)} days.` },
  },
  [NotificationType.AFFILIATE_PAYOUT_PAID]: {
    ar: (p, l) => ({ title: 'تم تحويل أرباحك', body: `حوّلنا ${money(l, p.amountMinor)} إلى وسيلة السحب التي اخترتها.${p.reference ? ` رقم العملية: ${str(p.reference)}.` : ''}` }),
    en: (p, l) => ({ title: 'Your earnings were sent', body: `We sent ${money(l, p.amountMinor)} to the payout method you chose.${p.reference ? ` Reference: ${str(p.reference)}.` : ''}` }),
  },
  [NotificationType.AFFILIATE_PAYOUT_REJECTED]: {
    ar: (p, l) => ({ title: 'تعذّر تنفيذ طلب السحب', body: `لم يُنفَّذ طلب سحب ${money(l, p.amountMinor)}.${p.reason ? ` السبب: ${str(p.reason)}.` : ''} عاد المبلغ إلى رصيدك المتاح.` }),
    en: (p, l) => ({ title: 'Your payout request was not completed', body: `The payout of ${money(l, p.amountMinor)} was not completed.${p.reason ? ` Reason: ${str(p.reason)}.` : ''} The amount is back in your available balance.` }),
  },
  [NotificationType.STUDENT_ORDER_PAID]: {
    ar: (p) => ({ title: 'تم تفعيل اشتراكك', body: `تم تأكيد الدفع للطلب ${str(p.code)} (${str(p.title)}). المحتوى متاح لك الآن.` }),
    en: (p) => ({ title: 'Your subscription is active', body: `Payment for order ${str(p.code)} (${str(p.title)}) is confirmed. The content is available to you now.` }),
  },
  [NotificationType.STUDENT_ORDER_REJECTED]: {
    ar: (p) => ({
      title: 'تعذّر قبول طلبك',
      body: `لم يُقبل إثبات التحويل للطلب ${str(p.code)}.${p.reason ? ` السبب: ${str(p.reason)}.` : ''} يُرجى مراجعة الطلب وإرسال إثبات جديد.`,
    }),
    en: (p) => ({
      title: 'Your order could not be accepted',
      body: `The transfer proof for order ${str(p.code)} was not accepted.${p.reason ? ` Reason: ${str(p.reason)}.` : ''} Please review the order and send a new proof.`,
    }),
  },
  [NotificationType.STUDENT_CERTIFICATE]: {
    ar: (p) => ({ title: 'تهانينا! صدرت شهادتك', body: `أتممت كورس «${str(p.course)}» وصدرت شهادتك.` }),
    en: (p) => ({ title: 'Congratulations! Your certificate is ready', body: `You completed the course “${str(p.course)}” and your certificate has been issued.` }),
  },
  [NotificationType.STUDENT_EXAM_RESULT]: {
    ar: (p) => ({ title: 'أُعلنت نتيجة الامتحان', body: `يمكنك الآن الاطّلاع على نتيجتك في امتحان «${str(p.exam)}».` }),
    en: (p) => ({ title: 'Exam results are out', body: `You can now see your result in the exam “${str(p.exam)}”.` }),
  },
  [NotificationType.STUDENT_SESSION_SOON]: {
    ar: (p) => ({ title: 'حصّتك تبدأ قريبًا', body: `تبدأ حصّة «${str(p.title)}» خلال أقل من ساعة.` }),
    en: (p) => ({ title: 'Your class starts soon', body: `The class “${str(p.title)}” starts in less than an hour.` }),
  },
  [NotificationType.STUDENT_SUBSCRIPTION_EXPIRING]: {
    ar: (p) => ({
      title: 'اشتراكك يوشك على الانتهاء',
      body: `ينتهي اشتراكك في «${str(p.title)}» ${Number(p.days) === 1 ? 'غدًا' : `خلال ${str(p.days)} أيام`}. يمكنك التجديد من صفحة اشتراكاتك.`,
    }),
    en: (p) => ({
      title: 'Your subscription ends soon',
      body: `Your subscription to “${str(p.title)}” ends ${Number(p.days) === 1 ? 'tomorrow' : `in ${str(p.days)} days`}. You can renew it from your account.`,
    }),
  },
};

type Label = { group: 'sales' | 'learning' | 'students' | 'billing' | 'assistant' | 'community'; ar: [string, string]; en: [string, string] };
const LABELS: Partial<Record<NotificationType, Label>> = {
  [NotificationType.ORDER_NEEDS_REVIEW]: { group: 'sales', ar: ['طلب بانتظار المراجعة', 'عندما يرسل طالب إثبات تحويل يحتاج إلى قبولك.'], en: ['Order awaiting review', 'When a student sends a transfer proof that needs your approval.'] },
  [NotificationType.ORDER_PAID]: { group: 'sales', ar: ['دفع طلب جديد', 'عند تأكيد دفع أي طلب، بالتحويل أو ببوابة دفع.'], en: ['New order paid', 'When any order is paid, by transfer or payment gateway.'] },
  [NotificationType.REVIEW_PENDING]: { group: 'learning', ar: ['رأي جديد بانتظار المراجعة', 'عندما يكتب طالب رأيه في كورس أو يعدّله.'], en: ['New review awaiting moderation', 'When a student writes or edits a course review.'] },
  [NotificationType.ESSAYS_GRADED]: { group: 'learning', ar: ['تصحيح الإجابات المقالية', 'عند انتهاء التصحيح الآلي لإجابات امتحان.'], en: ['Essay answers graded', 'When automatic grading of an exam’s answers finishes.'] },
  [NotificationType.SHARING_ALERT]: { group: 'students', ar: ['تنبيه مشاركة حساب', 'عند استخدام حساب طالب من أكثر من جهاز أو مدينة في اليوم.'], en: ['Account sharing alert', 'When a student account is used from several devices or cities in a day.'] },
  [NotificationType.WHATSAPP_BROKEN]: { group: 'billing', ar: ['انقطاع ربط واتساب', 'عند تعذّر الإرسال من رقم واتساب المنصّة.'], en: ['WhatsApp connection lost', "When messages can no longer be sent from the platform's WhatsApp number."] },
  [NotificationType.SUBSCRIPTION_EXPIRING]: { group: 'billing', ar: ['الباقة توشك على الانتهاء', 'قبل انتهاء الباقة أو التجربة بثلاثة أيام وبيوم.'], en: ['Plan ending soon', 'Three days and one day before the plan or trial ends.'] },
  [NotificationType.SUBSCRIPTION_RENEWED]: { group: 'billing', ar: ['تجديد الباقة', 'عند تجديد الباقة تلقائيًّا من المحفظة.'], en: ['Plan renewed', 'When the plan renews automatically from the wallet.'] },
  [NotificationType.SUBSCRIPTION_EXPIRED]: { group: 'billing', ar: ['انتهاء الباقة', 'عند انتهاء الباقة وتوقّف العمل على المنصّة.'], en: ['Plan ended', 'When the plan ends and work on the platform pauses.'] },
  [NotificationType.ASSISTANT_REPLY_READY]: { group: 'assistant', ar: ['اكتمال ردّ أطلس', 'عندما يُنهي أطلس ردًّا وأنت لست في المحادثة، أو ينتظر موافقتك على عملية.'], en: ['Atlas reply ready', 'When Atlas finishes a reply while you are away, or is waiting for your approval.'] },
  [NotificationType.ACCOUNT_TOPUP_APPROVED]: { group: 'billing', ar: ['قبول شحن المحفظة', 'عند إضافة رصيد شحنته إلى محفظتك.'], en: ['Top-up accepted', 'When a top-up you sent is added to your wallet.'] },
  [NotificationType.COMMUNITY_ANSWERED]: { group: 'community', ar: ['إجابة جديدة في المجتمع', 'عند نشر إجابة على سؤالك أو على منشور تتابعه.'], en: ['New community answer', 'When an answer is published on your question or a post you follow.'] },
  [NotificationType.COMMUNITY_ACCEPTED]: { group: 'community', ar: ['قبول إجابتك', 'عندما يختار صاحب السؤال إجابتك حلًّا.'], en: ['Answer accepted', 'When the author chooses your answer as the solution.'] },
  [NotificationType.COMMUNITY_FOLLOWED]: { group: 'community', ar: ['متابع جديد', 'عندما يبدأ عضو في متابعتك.'], en: ['New follower', 'When a member starts following you.'] },
  [NotificationType.COMMUNITY_REJECTED]: { group: 'community', ar: ['تعذّر نشر مشاركة', 'عند عدم نشر منشور أو إجابة لك، مع السبب.'], en: ['Contribution not published', 'When a post or answer of yours is not published, with the reason.'] },
  [NotificationType.ACCOUNT_PAYMENT_PAID]: { group: 'billing', ar: ['الدفع الإلكتروني', 'عند تأكيد دفعة بالبطاقة أو المحفظة الإلكترونية.'], en: ['Online payment', 'When a card or mobile-wallet payment is confirmed.'] },
  [NotificationType.AFFILIATE_REFERRAL]: { group: 'billing', ar: ['تسجيل من رابط الإحالة', 'عندما يسجّل مستخدم جديد عن طريق رابطك أو كودك.'], en: ['Referral sign-up', 'When a new user signs up through your link or code.'] },
  [NotificationType.AFFILIATE_COMMISSION]: { group: 'billing', ar: ['عمولة جديدة', 'عند أول اشتراك مدفوع لمن أحلته.'], en: ['New commission', 'When someone you referred makes their first paid subscription.'] },
  [NotificationType.AFFILIATE_PAYOUT_PAID]: { group: 'billing', ar: ['تحويل الأرباح', 'عند تحويل طلب سحب أرباحك.'], en: ['Earnings sent', 'When your payout request is sent.'] },
  [NotificationType.ACCOUNT_TOPUP_REJECTED]: { group: 'billing', ar: ['رفض شحن المحفظة', 'عند رفض طلب شحن، مع السبب.'], en: ['Top-up not accepted', 'When a top-up request is declined, with the reason.'] },
};

export function notificationLabel(type: NotificationType, locale: SupportedLocale) {
  const label = LABELS[type];
  if (!label) return null;
  const [name, hint] = locale === 'en' ? label.en : label.ar;
  return { group: label.group, name, hint };
}

export function renderStored(row: { type: NotificationType; params?: NotificationParams | null; count?: number | null }, locale: SupportedLocale) {
  return renderNotification(row.type, { ...(row.params ?? {}), total: row.count ?? 1 }, locale);
}

export function renderNotification(type: NotificationType, params: NotificationParams, locale: SupportedLocale): RenderedNotificationText {
  const copy = COPY[type];
  if (!copy) return { title: '', body: '' };
  return copy[locale === 'en' ? 'en' : 'ar'](params ?? {}, locale);
}

export function cleanNotificationParams(params: NotificationParams): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params ?? {})) {
    if (typeof value === 'string') clean[key] = value.trim().slice(0, NOTIFICATION_PARAM_MAX);
    else if (typeof value === 'number' && Number.isFinite(value)) clean[key] = value;
    else if (typeof value === 'boolean') clean[key] = value;
  }
  return clean;
}

export function safeNotificationLink(link: string | null | undefined): string | null {
  return typeof link === 'string' && link.length <= 300 && !link.includes('..') && NOTIFICATION_LINK_PATTERN.test(link) ? link : null;
}
