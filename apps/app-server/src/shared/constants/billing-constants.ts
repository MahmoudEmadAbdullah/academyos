import { UNLIMITED } from '@academyos/constants';
import {
  EntitlementKind,
  PlanKey,
  PlanKind,
  SubscriptionPeriod,
  TransferMethodKind,
} from '@academyos/enums';

export interface EntitlementDefinition {
  kind: EntitlementKind;
  group: 'team' | 'brand' | 'content' | 'exams' | 'ai' | 'sales' | 'insights';
  label: { ar: string; en: string };
  unit?: 'count' | 'mb';
  fallback: number | boolean;
}

export const ENTITLEMENTS = {
  team_members: {
    kind: EntitlementKind.LIMIT,
    group: 'team',
    unit: 'count',
    fallback: 0,
    label: { ar: 'أعضاء الفريق', en: 'Team members' },
  },
  custom_roles: {
    kind: EntitlementKind.LIMIT,
    group: 'team',
    unit: 'count',
    fallback: 0,
    label: { ar: 'الأدوار المخصّصة', en: 'Custom roles' },
  },
  custom_domains: {
    kind: EntitlementKind.LIMIT,
    group: 'brand',
    unit: 'count',
    fallback: 0,
    label: { ar: 'النطاقات الخاصّة', en: 'Custom domains' },
  },
  remove_branding: {
    kind: EntitlementKind.FEATURE,
    group: 'brand',
    fallback: false,
    label: { ar: 'إزالة شارة أكاديمي أو إس', en: 'Remove AcademyOS badge' },
  },
  courses: {
    kind: EntitlementKind.LIMIT,
    group: 'content',
    unit: 'count',
    fallback: 0,
    label: { ar: 'الكورسات', en: 'Courses' },
  },
  students: {
    kind: EntitlementKind.LIMIT,
    group: 'content',
    unit: 'count',
    fallback: 0,
    label: { ar: 'الطلاب', en: 'Students' },
  },
  storage_mb: {
    kind: EntitlementKind.LIMIT,
    group: 'content',
    unit: 'mb',
    fallback: 0,
    label: { ar: 'مساحة التخزين', en: 'Storage' },
  },
  theme_copies: {
    kind: EntitlementKind.LIMIT,
    group: 'brand',
    unit: 'count',
    fallback: 1,
    label: { ar: 'نسخ القوالب', en: 'Theme copies' },
  },
  exams: {
    kind: EntitlementKind.FEATURE,
    group: 'exams',
    fallback: false,
    label: { ar: 'الامتحانات وبنك الأسئلة', en: 'Exams and question bank' },
  },
  daily_practice: {
    kind: EntitlementKind.FEATURE,
    group: 'exams',
    fallback: false,
    label: { ar: 'التدريب اليومي', en: 'Daily practice' },
  },
  ai_essay_grading: {
    kind: EntitlementKind.QUOTA,
    group: 'ai',
    unit: 'count',
    fallback: 0,
    label: { ar: 'تصحيح مقالي بالذكاء الاصطناعي شهريًّا', en: 'AI essay gradings per month' },
  },
  guardian_whatsapp: {
    kind: EntitlementKind.QUOTA,
    group: 'exams',
    unit: 'count',
    fallback: 0,
    label: { ar: 'رسائل واتساب لأولياء الأمور شهريًّا', en: 'WhatsApp messages to parents per month' },
  },
  atlas_credits: {
    kind: EntitlementKind.QUOTA,
    group: 'ai',
    unit: 'count',
    fallback: 0,
    label: { ar: 'كريدت أطلس شهريًّا', en: 'Atlas credits per month' },
  },
  coupons: {
    kind: EntitlementKind.FEATURE,
    group: 'sales',
    fallback: false,
    label: { ar: 'كوبونات الخصم', en: 'Discount coupons' },
  },
  online_payments: {
    kind: EntitlementKind.FEATURE,
    group: 'sales',
    fallback: false,
    label: { ar: 'بوابات الدفع الآلية', en: 'Online payment gateways' },
  },
  advanced_analytics: {
    kind: EntitlementKind.FEATURE,
    group: 'insights',
    fallback: false,
    label: { ar: 'التحليلات المتقدّمة والتحليل الأسبوعي', en: 'Advanced analytics and weekly insights' },
  },
  leak_tracer: {
    kind: EntitlementKind.FEATURE,
    group: 'insights',
    fallback: false,
    label: { ar: 'كاشف التسريب', en: 'Leak tracer' },
  },
} as const satisfies Record<string, EntitlementDefinition>;

export type EntitlementKey = keyof typeof ENTITLEMENTS;
export type EntitlementValue = number | boolean;
export type EntitlementValues = Partial<Record<EntitlementKey, EntitlementValue>>;

export type LocalizedLabel = { ar: string; en: string };

export const ENTITLEMENT_GROUPS: Record<EntitlementDefinition['group'], { label: LocalizedLabel; order: number }> = {
  content: { label: { ar: 'المحتوى', en: 'Content' }, order: 1 },
  team: { label: { ar: 'الفريق', en: 'Team' }, order: 2 },
  brand: { label: { ar: 'الهوية', en: 'Branding' }, order: 3 },
  exams: { label: { ar: 'الامتحانات', en: 'Exams' }, order: 4 },
  ai: { label: { ar: 'الذكاء الاصطناعي', en: 'AI' }, order: 5 },
  sales: { label: { ar: 'المبيعات', en: 'Sales' }, order: 6 },
  insights: { label: { ar: 'التحليلات والحماية', en: 'Analytics and protection' }, order: 7 },
};

export const ENTITLEMENT_KEYS = Object.keys(ENTITLEMENTS) as EntitlementKey[];

export const isEntitlementKey = (value: unknown): value is EntitlementKey =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(ENTITLEMENTS, value);

export const PERIOD_LABEL_AR: Record<SubscriptionPeriod, string> = {
  [SubscriptionPeriod.MONTHLY]: 'شهري',
  [SubscriptionPeriod.QUARTERLY]: 'ربع سنوي',
  [SubscriptionPeriod.YEARLY]: 'سنوي',
};

export const TRIAL_DAYS = 7;

export const PROMO_MAX_FAILED_ATTEMPTS = 8;
export const PROMO_ATTEMPT_WINDOW_SEC = 60 * 60;

export interface TransferMethodSeed {
  kind: TransferMethodKind;
  label: LocalizedLabel;
  number: string;
  holderName: string;
  instructions: LocalizedLabel;
}

export const DEFAULT_TRANSFER_METHODS: TransferMethodSeed[] = [
  {
    kind: TransferMethodKind.WALLET,
    label: { ar: 'فودافون كاش', en: 'Vodafone Cash' },
    number: '01030919015',
    holderName: '',
    instructions: {
      ar: 'حوّل المبلغ إلى الرقم ثم ارفع لقطة شاشة لإيصال التحويل.',
      en: 'Transfer the amount to this number, then upload a screenshot of the receipt.',
    },
  },
];

export const TOPUP_MAX_PENDING = 3;
export const TOPUP_PER_DAY = 10;
export const TOPUP_MAX_MINOR = 100_000 * 100;

export const RENEWAL_REMINDER_DAYS = [3, 1];

export const PAYMENT_CHECKOUT_TTL_MS = 2 * 60 * 60 * 1000;
export const PAYMENT_RECONCILE_AFTER_MS = 10 * 60 * 1000;
export const PAYMENT_FULFILLMENT_ALERT_MS = 60 * 60 * 1000;
export const PAYMENT_MAX_PER_HOUR = 10;
export const PAYMENT_EVENT_REJECTED_TTL_SEC = 30 * 24 * 60 * 60;
export const PAYMENT_REASON_MAX = 300;

export interface PlanSeed {
  key: PlanKey;
  kind: PlanKind;
  name: { ar: string; en: string };
  description: { ar: string; en: string };
  prices: Record<SubscriptionPeriod, number> | null;
  order: number;
  recommended: boolean;
  version: number;
  entitlements: Record<EntitlementKey, EntitlementValue>;
}

export const DEFAULT_PLANS: PlanSeed[] = [
  {
    key: PlanKey.TRIAL,
    kind: PlanKind.TRIAL,
    name: { ar: 'التجربة المجانية', en: 'Free trial' },
    description: {
      ar: 'سبعة أيام تجرّب فيها كل مزايا المنصّة بحدود صغيرة، قبل أن تختار باقتك.',
      en: 'Seven days to try every feature within small limits before you choose a plan.',
    },
    prices: null,
    order: 0,
    recommended: false,
    version: 4,
    entitlements: {
      team_members: 1,
      custom_roles: 1,
      custom_domains: 1,
      remove_branding: true,
      courses: 2,
      students: 25,
      storage_mb: 1024,
      theme_copies: 2,
      exams: true,
      daily_practice: true,
      ai_essay_grading: 5,
      guardian_whatsapp: 0,
      atlas_credits: 500,
      coupons: true,
      online_payments: true,
      advanced_analytics: true,
      leak_tracer: true,
    },
  },
  {
    key: PlanKey.NAWA,
    kind: PlanKind.PAID,
    name: { ar: 'نواة', en: 'Nawa' },
    description: {
      ar: 'انطلاقة المدرّس: موقع باسم أكاديميتك، كورسات وامتحانات، وكوبونات خصم — كل ما تحتاجه لتبدأ البيع.',
      en: 'A teacher’s starting point: a site under your academy’s name, courses, exams and discount coupons — everything you need to start selling.',
    },
    prices: { monthly: 399, quarterly: 1080, yearly: 3830 },
    order: 1,
    recommended: false,
    version: 3,
    entitlements: {
      team_members: 1,
      custom_roles: 0,
      custom_domains: 0,
      remove_branding: false,
      courses: 10,
      students: 500,
      storage_mb: 20 * 1024,
      theme_copies: 2,
      exams: true,
      daily_practice: false,
      ai_essay_grading: 0,
      guardian_whatsapp: 0,
      atlas_credits: 2500,
      coupons: true,
      online_payments: false,
      advanced_analytics: false,
      leak_tracer: false,
    },
  },
  {
    key: PlanKey.KAYAN,
    kind: PlanKind.PAID,
    name: { ar: 'كيان', en: 'Kayan' },
    description: {
      ar: 'لمنصّة تكبر: نطاقك الخاص، دفع إلكتروني، تدريب يومي وتصحيح آلي، وتحليلات تعرّفك بطلابك — مع فريق يساعدك.',
      en: 'For a growing platform: your own domain, online payments, daily practice and AI grading, and analytics that show you your students — with a team beside you.',
    },
    prices: { monthly: 999, quarterly: 2700, yearly: 9590 },
    order: 2,
    recommended: true,
    version: 4,
    entitlements: {
      team_members: 5,
      custom_roles: 3,
      custom_domains: 1,
      remove_branding: false,
      courses: 50,
      students: 3000,
      storage_mb: 100 * 1024,
      theme_copies: 5,
      exams: true,
      daily_practice: true,
      ai_essay_grading: 200,
      guardian_whatsapp: 0,
      atlas_credits: 12000,
      coupons: true,
      online_payments: true,
      advanced_analytics: true,
      leak_tracer: true,
    },
  },
  {
    key: PlanKey.SARH,
    kind: PlanKind.PAID,
    name: { ar: 'صرح', en: 'Sarh' },
    description: {
      ar: 'للأكاديميات والمراكز: كورسات وطلاب بلا حدّ، فريق كامل بأدواره، عدّة نطاقات، وهويتك وحدها دون شارة أكاديمي أو إس.',
      en: 'For academies and centres: unlimited courses and students, a full team with its roles, several domains, and your brand alone without the AcademyOS badge.',
    },
    prices: { monthly: 2499, quarterly: 6750, yearly: 23990 },
    order: 3,
    recommended: false,
    version: 4,
    entitlements: {
      team_members: 20,
      custom_roles: UNLIMITED,
      custom_domains: 3,
      remove_branding: true,
      courses: UNLIMITED,
      students: UNLIMITED,
      storage_mb: 500 * 1024,
      theme_copies: 10,
      exams: true,
      daily_practice: true,
      ai_essay_grading: 1000,
      guardian_whatsapp: 0,
      atlas_credits: 35000,
      coupons: true,
      online_payments: true,
      advanced_analytics: true,
      leak_tracer: true,
    },
  },
];

export const planLabel = (name: { ar?: string; en?: string } | null | undefined): string => {
  const ar = name?.ar?.trim();
  const en = name?.en?.trim();
  return ar && en && ar !== en ? `${ar} - ${en}` : ar || en || '';
};

export const ATLAS_TOKENS_PER_CREDIT = 1000;

export const tokensToCredits = (tokens: number): number =>
  Math.max(1, Math.ceil(Math.max(0, tokens) / ATLAS_TOKENS_PER_CREDIT));

export const QUOTA_PACK_ENTITLEMENTS: EntitlementKey[] = ENTITLEMENT_KEYS.filter(
  (key) => ENTITLEMENTS[key].kind === EntitlementKind.QUOTA,
);

export interface QuotaPackSeed {
  key: string;
  entitlement: EntitlementKey;
  name: LocalizedLabel;
  amount: number;
  price: number;
  version: number;
}

export const DEFAULT_QUOTA_PACKS: QuotaPackSeed[] = [
  { key: 'atlas-credits-2500', entitlement: 'atlas_credits', name: { ar: '750 كريدت أطلس', en: '750 Atlas credits' }, amount: 750, price: 49, version: 3 },
  { key: 'atlas-credits-12500', entitlement: 'atlas_credits', name: { ar: '3,000 كريدت أطلس', en: '3,000 Atlas credits' }, amount: 3000, price: 199, version: 3 },
  { key: 'atlas-credits-50000', entitlement: 'atlas_credits', name: { ar: '9,000 كريدت أطلس', en: '9,000 Atlas credits' }, amount: 9000, price: 599, version: 3 },
  { key: 'essay-50', entitlement: 'ai_essay_grading', name: { ar: '50 تصحيح مقالي', en: '50 essay gradings' }, amount: 50, price: 49, version: 1 },
  { key: 'essay-200', entitlement: 'ai_essay_grading', name: { ar: '200 تصحيح مقالي', en: '200 essay gradings' }, amount: 200, price: 149, version: 1 },
  { key: 'essay-1000', entitlement: 'ai_essay_grading', name: { ar: '1,000 تصحيح مقالي', en: '1,000 essay gradings' }, amount: 1000, price: 499, version: 1 },
];
