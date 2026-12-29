import { TRIAL_DAYS } from './billing-constants';
import { LegalPageKey } from '@academyos/constants';

export interface FaqCategorySeed {
  key: string;
  title: { ar: string; en: string };
}

export interface FaqItemSeed {
  key: string;
  category: string;
  question: { ar: string; en: string };
  answer: { ar: string; en: string };
}

export const DEFAULT_FAQ_CATEGORIES: FaqCategorySeed[] = [
  { key: 'start', title: { ar: 'البدء', en: 'Getting started' } },
  { key: 'plans', title: { ar: 'الباقات والاشتراك', en: 'Plans and subscription' } },
  { key: 'payments', title: { ar: 'الدفع والمحفظة', en: 'Payments and wallet' } },
  { key: 'platform', title: { ar: 'المنصّة والحماية', en: 'Platform and protection' } },
];

export const DEFAULT_FAQ_ITEMS: FaqItemSeed[] = [
  {
    key: 'tech-skills',
    category: 'start',
    question: { ar: 'هل أحتاج إلى خبرة تقنية أو إلى مبرمج؟', en: 'Do I need technical skills or a developer?' },
    answer: {
      ar: 'لا. تنشئ منصّتك وتعدّل قالبها من المحرّر المرئي، وترفع دروسك كما ترفع أي ملف. كل تعديل يبقى مسوّدةً حتى تنشره.',
      en: 'No. You create your platform and restyle its template in the visual editor, and upload lessons the way you upload any file. Every edit stays a draft until you publish it.',
    },
  },
  {
    key: 'free-trial',
    category: 'start',
    question: { ar: 'هل توجد فترة تجربة مجانية؟', en: 'Is there a free trial?' },
    answer: {
      ar: `نعم. كل منصّة جديدة تبدأ بتجربة مجانية لمدّة ${TRIAL_DAYS} أيام دون أي دفع، تجرّب فيها كل المزايا بحدود صغيرة، وبعدها تختار الباقة المناسبة لتواصل العمل.`,
      en: `Yes. Every new platform starts with a free ${TRIAL_DAYS}-day trial with no payment, where you can try every feature within small limits, after which you pick the plan that suits you.`,
    },
  },
  {
    key: 'own-domain',
    category: 'start',
    question: { ar: 'هل يمكن أن أستعمل نطاقي الخاص؟', en: 'Can I use my own domain?' },
    answer: {
      ar: 'نعم. تبدأ منصّتك برابط جاهز على نطاق فرعي، ثم تربط نطاقك الخاص في الباقات التي تتضمّنه فيراها طلابك باسمك أنت.',
      en: 'Yes. Your platform starts on a ready subdomain link, and on plans that include it you connect your own domain so students see it under your name.',
    },
  },
  {
    key: 'move-students',
    category: 'start',
    question: { ar: 'كيف أنقل طلابي من مجموعات واتساب؟', en: 'How do I move my students from WhatsApp groups?' },
    answer: {
      ar: 'تشارك رابط منصّتك أو كود انضمام لمجموعة، فيسجّل كل طالب بنفسه ويجد كورساته في انتظاره.',
      en: 'Share your platform link or a group join code. Each student signs up on their own and finds their courses waiting.',
    },
  },
  {
    key: 'change-plan',
    category: 'plans',
    question: { ar: 'هل يمكنني تغيير باقتي بعد الاشتراك؟', en: 'Can I change my plan after subscribing?' },
    answer: {
      ar: 'نعم. الترقية تسري فورًا ويُحتسب لك رصيد الأيام المتبقّية من باقتك الحالية، والانتقال إلى باقة أقل يسري عند نهاية فترتك المدفوعة.',
      en: 'Yes. Upgrades apply immediately and you are credited for the days left on your current plan. Moving to a lower plan applies at the end of your paid period.',
    },
  },
  {
    key: 'stop-subscription',
    category: 'plans',
    question: { ar: 'هل يمكنني إيقاف الاشتراك في أي وقت؟', en: 'Can I stop my subscription at any time?' },
    answer: {
      ar: 'نعم. توقف التجديد التلقائي وتستمرّ باقتك حتى نهاية مدّتها دون أي خصم جديد.',
      en: 'Yes. Turn off auto-renewal and your plan continues until the end of its period with no further charge.',
    },
  },
  {
    key: 'plan-expiry',
    category: 'plans',
    question: { ar: 'ماذا يحدث عند انتهاء الباقة؟', en: 'What happens when the plan ends?' },
    answer: {
      ar: 'يتوقّف العمل على لوحة التحكم مؤقّتًا، وتبقى بياناتك وموقعك محفوظة بالكامل وتعود فور تجديد الباقة.',
      en: 'Work in the dashboard pauses, while your data and site stay fully preserved and return as soon as you renew.',
    },
  },
  {
    key: 'atlas-credits',
    category: 'plans',
    question: { ar: 'ما هو كريدت أطلس؟', en: 'What are Atlas credits?' },
    answer: {
      ar: 'أطلس هو مساعدك الذكي داخل اللوحة، ويُحتسب استخدامه بالكريدت بحسب حجم كل سؤال وإجابته. لكل باقة رصيد شهري، وإن احتجت أكثر تشتري حزمة إضافية من محفظتك دون تغيير الباقة.',
      en: 'Atlas is your assistant inside the dashboard, and its use is counted in credits according to the size of each question and answer. Every plan has a monthly allowance, and if you need more you buy an add-on pack from your wallet without changing plans.',
    },
  },
  {
    key: 'pay-academyos',
    category: 'payments',
    question: { ar: 'كيف أدفع قيمة الاشتراك؟', en: 'How do I pay for my subscription?' },
    answer: {
      ar: 'تشحن محفظتك بتحويل على رقم التحويل الظاهر في لوحتك وترفع صورة الإيصال، وبعد مراجعة فريقنا يُضاف الرصيد وتشترك منه في الباقة التي تختارها.',
      en: 'You top up your wallet by transferring to the number shown in your dashboard and uploading the receipt. Once our team reviews it, the balance is added and you subscribe from it to the plan you choose.',
    },
  },
  {
    key: 'wallet-balance',
    category: 'payments',
    question: { ar: 'هل رصيد المحفظة ينتهي أو يُستردّ نقدًا؟', en: 'Does the wallet balance expire or get refunded in cash?' },
    answer: {
      ar: 'الرصيد يبقى في محفظتك لاستخدامه داخل أكاديمي أو إس — في الاشتراك والتجديد والحِزم الإضافية — وهو رصيد واحد لكل منصّاتك، ولا يُستردّ نقدًا.',
      en: 'The balance stays in your wallet for use inside AcademyOS — subscribing, renewing and add-on packs — as a single balance across all your platforms. It is not refunded in cash.',
    },
  },
  {
    key: 'student-payments',
    category: 'payments',
    question: { ar: 'كيف يدفع طلابي، وكيف يصلني المال؟', en: 'How do my students pay, and how does the money reach me?' },
    answer: {
      ar: 'بالبطاقات عبر Paymob وStripe وPayPal في الباقات التي تتضمّن الدفع الإلكتروني، أو بـInstaPay والمحفظة الإلكترونية والتحويل البنكي مع مراجعتك للإيصال. تربط حساباتك أنت في هذه الوسائل.',
      en: 'By card through Paymob, Stripe and PayPal on plans that include online payments, or by InstaPay, mobile wallet and bank transfer with your review of the receipt. You connect your own accounts for these methods.',
    },
  },
  {
    key: 'leak-protection',
    category: 'platform',
    question: { ar: 'كيف تحمي المنصّة كورساتي من التسريب؟', en: 'How does the platform protect my courses from leaks?' },
    answer: {
      ar: 'الفيديو مشفّر بعلامة مائية تحمل رقم الطالب، والملفات مختومة برقمه، والجلسات مرتبطة بالجهاز. وإن وجدت لقطة مسرّبة، يوصلك كاشف التسريب من الرقم الظاهر فيها إلى الحساب وأجهزته.',
      en: 'Video is encrypted with a watermark carrying the student’s number, files are stamped with it, and sessions are tied to the device. If you find a leaked screenshot, the leak tracer takes you from the number shown in it to the account and its devices.',
    },
  },
  {
    key: 'team',
    category: 'platform',
    question: { ar: 'هل يعمل معي مساعدون على المنصّة؟', en: 'Can assistants work with me on the platform?' },
    answer: {
      ar: 'نعم. تنشئ أدوارًا بصلاحيات محدّدة، مثل مساعد تصحيح أو مراجع تحويلات، وتدعو كل عضو بالبريد أو برقم الهاتف — بحسب عدد الأعضاء في باقتك.',
      en: 'Yes. Create roles with specific permissions, such as a grading assistant or a transfer reviewer, and invite each member by email or phone number — up to the team size in your plan.',
    },
  },
];

export const LEGAL_SECTIONS_MAX = 30;
export const LEGAL_TITLE_MAX = 120;
export const LEGAL_LEAD_MAX = 600;
export const LEGAL_BODY_MAX = 5000;
export const LEGAL_TOTAL_MAX = 60000;

type Text = { ar: string; en: string };
export interface LegalPageSeed {
  key: LegalPageKey;
  title: Text;
  headline: Text;
  lead: Text;
  sections: { title: Text; body: Text }[];
}
