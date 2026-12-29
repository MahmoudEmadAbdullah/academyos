export const AFFILIATE_PROGRAM_DEFAULTS = {
  rateBps: 1500,
  holdDays: 14,
  minPayoutMinor: 50_000,
  cookieDays: 30,
} as const;

export const AFFILIATE_RATE_BPS_MAX = 5000;
export const AFFILIATE_HOLD_DAYS_MAX = 90;
export const AFFILIATE_MIN_PAYOUT_MAX_MINOR = 1_000_000;

export const AFFILIATE_CODES_MAX = 5;
export const AFFILIATE_CODE_LABEL_MAX = 40;
export const AFFILIATE_RESERVED_FRAGMENTS = ['ACADEMYOS', 'EASYEDO', 'IZIEDU'] as const;
export const AFFILIATE_RESERVED_CODES = ['ADMIN', 'SUPPORT', 'STAFF', 'TEAM', 'OFFICIAL', 'EASY', 'EDU', 'TEST', 'NULL', 'UNDEFINED'] as const;
export const AFFILIATE_GENERATED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const AFFILIATE_GENERATED_LENGTH = 8;

export const AFFILIATE_REFERRAL_VIA = ['link', 'code'] as const;
export type AffiliateReferralVia = (typeof AFFILIATE_REFERRAL_VIA)[number];

export const AFFILIATE_SIGNAL_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
export const AFFILIATE_MIN_ACCOUNT_AGE_MS = 24 * 60 * 60 * 1000;

export const AFFILIATE_COMMISSION_LOOKBACK_MS = 3 * 24 * 60 * 60 * 1000;

export const AFFILIATE_PAYOUT_COUNTRY = 'EG';
export const AFFILIATE_HOLDER_NAME_MIN = 3;
export const AFFILIATE_HOLDER_NAME_MAX = 80;
export const AFFILIATE_PAYOUT_REFERENCE_MAX = 120;
export const AFFILIATE_REASON_MIN = 5;
export const AFFILIATE_REASON_MAX = 300;
export const AFFILIATE_PAYOUTS_PER_DAY = 5;

export const AFFILIATE_CLICKS_PER_IP_DAY = 30;
export const AFFILIATE_CLICK_TTL_DAYS = 400;

export const AFFILIATE_PAGE_SIZE = 20;
export const AFFILIATE_PAGE_MAX = 100;

export const AFFILIATE_TERMS_PAGE_KEY = 'affiliate';

