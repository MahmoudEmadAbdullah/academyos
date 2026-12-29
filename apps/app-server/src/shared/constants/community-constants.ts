import {
  CommunityBanDuration,
  CommunityLinkKind,
  CommunityPostKind,
  CommunityReasonCode,
} from '@academyos/constants';

export const COMMUNITY_STRIKE_REASONS: ReadonlySet<CommunityReasonCode> = new Set(['abuse', 'spam']);

export const COMMUNITY_ACCESS_LEVELS = ['none', 'read', 'write'] as const;
export type CommunityAccessLevel = (typeof COMMUNITY_ACCESS_LEVELS)[number];

export const COMMUNITY_RATE = {
  postsPerHour: 5,
  postsPerDay: 20,
  answersPerHour: 20,
  commentsPerHour: 40,
  votesPerHour: 150,
  reportsPerDay: 20,
  followsPerHour: 60,
} as const;

export const COMMUNITY_MIN_ACCOUNT_AGE_MS = 24 * 60 * 60 * 1000;

export const COMMUNITY_DOWNVOTE_MIN_CONTRIBUTIONS = 10;

export const COMMUNITY_AUTO_HIDE_REPORTS = 3;
export const COMMUNITY_REPORTER_MIN_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export const COMMUNITY_STRIKES = { count: 3, windowMs: 30 * 24 * 60 * 60 * 1000, banMs: 7 * 24 * 60 * 60 * 1000 } as const;

export const COMMUNITY_BAN_MS: Record<Exclude<CommunityBanDuration, 'permanent'>, number> = {
  day: 24 * 60 * 60 * 1000,
  week: 7 * 24 * 60 * 60 * 1000,
  month: 30 * 24 * 60 * 60 * 1000,
};

export const COMMUNITY_AI = { approveAt: 70, rejectAt: 25, retryAfterMs: 10 * 60 * 1000, maxAttempts: 3 } as const;

export const communityAiDailyMax = (): number => {
  const value = Number(process.env.COMMUNITY_AI_DAILY_MAX);
  return Number.isFinite(value) && value >= 0 ? value : 2000;
};

export const COMMUNITY_LINK_HOSTS: Record<Exclude<CommunityLinkKind, 'website'>, string[]> = {
  linkedin: ['linkedin.com'],
  facebook: ['facebook.com', 'fb.com'],
  instagram: ['instagram.com'],
  youtube: ['youtube.com', 'youtu.be'],
  x: ['x.com', 'twitter.com'],
  tiktok: ['tiktok.com'],
};

export const COMMUNITY_CATEGORY_SEEDS: Array<{
  key: string;
  kind: CommunityPostKind;
  staffOnly?: boolean;
  openToInactive?: boolean;
  name: { ar: string; en: string };
  description: { ar: string; en: string };
}> = [
  {
    key: 'announcements',
    kind: 'announcement',
    staffOnly: true,
    name: { ar: 'إعلانات أكاديمي أو إس', en: 'AcademyOS announcements' },
    description: { ar: 'الميزات الجديدة والتحديثات من فريق أكاديمي أو إس.', en: 'New features and updates from the AcademyOS team.' },
  },
  {
    key: 'getting-started',
    kind: 'question',
    name: { ar: 'البداية', en: 'Getting started' },
    description: { ar: 'تجهيز المنصّة وأول كورس وأول طالب.', en: 'Setting up your platform, first course and first student.' },
  },
  {
    key: 'courses',
    kind: 'question',
    name: { ar: 'الكورسات والمحتوى', en: 'Courses & content' },
    description: { ar: 'الدروس والفيديو والامتحانات والتدريب.', en: 'Lessons, video, exams and practice.' },
  },
  {
    key: 'sales',
    kind: 'question',
    name: { ar: 'المبيعات والدفع', en: 'Sales & payments' },
    description: { ar: 'العروض والكوبونات وطرق الدفع والتحويلات.', en: 'Offers, coupons, payment methods and transfers.' },
  },
  {
    key: 'marketing',
    kind: 'discussion',
    name: { ar: 'التسويق والنموّ', en: 'Marketing & growth' },
    description: { ar: 'كيف تصل إلى طلاب أكثر وتحتفظ بهم.', en: 'Reaching more students and keeping them.' },
  },
  {
    key: 'design',
    kind: 'question',
    name: { ar: 'القوالب والتصميم', en: 'Themes & design' },
    description: { ar: 'شكل المنصّة والقوائم والصفحات.', en: 'How your platform looks: menus and pages.' },
  },
  {
    key: 'showcase',
    kind: 'discussion',
    name: { ar: 'تجارب ناجحة', en: 'Success stories' },
    description: { ar: 'شارك ما نجح معك ليستفيد منه غيرك.', en: 'Share what worked for you so others can learn.' },
  },
  {
    key: 'billing-help',
    kind: 'question',
    openToInactive: true,
    name: { ar: 'الاشتراك والدفع', en: 'Subscription & billing' },
    description: { ar: 'أسئلة الباقات والتجديد وشحن المحفظة — مفتوح للجميع.', en: 'Plans, renewal and wallet top-ups — open to everyone.' },
  },
  {
    key: 'feature-requests',
    kind: 'feature',
    name: { ar: 'طلبات الميزات', en: 'Feature requests' },
    description: { ar: 'اقترح ميزة وصوّت على اقتراحات غيرك.', en: 'Suggest a feature and vote on others’ ideas.' },
  },
];
