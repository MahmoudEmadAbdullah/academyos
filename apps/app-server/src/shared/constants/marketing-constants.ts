export const MARKETING_SOURCES = [
  'meta',
  'facebook',
  'instagram',
  'tiktok',
  'google',
  'youtube',
  'snapchat',
  'x',
  'linkedin',
  'whatsapp',
  'telegram',
  'sms',
  'email',
  'influencer',
  'partner',
  'event',
  'print',
  'website',
  'sales',
] as const;
export type MarketingSource = (typeof MARKETING_SOURCES)[number];

export const MARKETING_MEDIUMS = [
  'paid',
  'organic',
  'post',
  'story',
  'reel',
  'video',
  'message',
  'group',
  'comment',
  'pinned',
  'profile',
  'live',
  'qr',
  'button',
  'referral',
  'newsletter',
  'webinar',
] as const;
export type MarketingMedium = (typeof MARKETING_MEDIUMS)[number];

export const MARKETING_SOURCE_ALIASES: Record<string, MarketingSource> = {
  fb: 'facebook',
  'facebook.com': 'facebook',
  ig: 'instagram',
  insta: 'instagram',
  'instagram.com': 'instagram',
  'meta-ads': 'meta',
  metaads: 'meta',
  adwords: 'google',
  'google-ads': 'google',
  googleads: 'google',
  'google.com': 'google',
  'tiktok.com': 'tiktok',
  tt: 'tiktok',
  yt: 'youtube',
  'youtube.com': 'youtube',
  wa: 'whatsapp',
  'whatsapp.com': 'whatsapp',
  tg: 'telegram',
  twitter: 'x',
  'twitter.com': 'x',
  'x.com': 'x',
  'linkedin.com': 'linkedin',
};

export const MARKETING_EMPTY_VALUES = ['(not set)', 'not set', '(not_set)', '(none)', 'none', '(not provided)', 'null', 'undefined', '{{campaign.name}}'] as const;

export const MARKETING_SUBJECT_MAX = 60;

export const MARKETING_UTM_MAX = 120;
export const MARKETING_PAGE_MAX = 150;
export const MARKETING_CTA_MAX = 64;
export const MARKETING_AD_ID_MAX = 200;

export const MARKETING_PAGE_KINDS = ['landing', 'article', 'dashboard'] as const;
export type MarketingPageKind = (typeof MARKETING_PAGE_KINDS)[number];

export const MARKETING_VISITOR_COOKIE = 'academyos_vid';
export const MARKETING_COOKIE_DAYS = 90;

export const MARKETING_CLICK_MAX_AGE_MS = MARKETING_COOKIE_DAYS * 24 * 60 * 60 * 1000;
export const MARKETING_CLICK_TTL_DAYS = 400;
export const MARKETING_CLICKS_PER_IP_DAY = 60;

export const MARKETING_CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export const MARKETING_CODE_LENGTH = 5;
export const MARKETING_SLUG_RANDOM_LENGTH = 6;

export const MARKETING_NAME_MAX = 120;
export const MARKETING_NOTE_MAX = 1000;
export const MARKETING_TAGS_MAX = 10;

export const MARKETING_CONTENT_KINDS = ['video', 'image', 'carousel', 'story', 'text', 'landing', 'other'] as const;
export const MARKETING_AUDIENCE_KINDS = ['teachers', 'centers', 'academies', 'schools', 'retargeting', 'lookalike', 'influencer', 'sales_rep', 'other'] as const;

export const CONVERSION_WINDOWS = [7, 30, 90] as const;
export const DEFAULT_CONVERSION_WINDOW = 30;

export const MARKETING_MIN_SAMPLE = 30;

export const MARKETING_CONVERSION_LOOKBACK_MS = 3 * 24 * 60 * 60 * 1000;

export const MARKETING_CONVERSION_KINDS = ['first', 'later'] as const;
export type MarketingConversionKind = (typeof MARKETING_CONVERSION_KINDS)[number];

export const MARKETING_LOG_PAGE_MAX = 100;
export const MARKETING_TOP_ROWS = 50;
export const MARKETING_JOURNEYS_MAX = 30;

export const MARKETING_COST_MAX_MINOR = 1_000_000_000;
export const MARKETING_COST_MAX_DAYS = 366;

