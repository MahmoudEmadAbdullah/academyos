export const BUNDLE_MIN_COURSES = 2;
export const BUNDLE_MAX_COURSES = 50;

export const COUPON_MAX_PERCENT = 95;

export const ORDER_TTL_MS = 48 * 60 * 60 * 1000;

export const ORDER_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ORDER_CODE_LENGTH = 6;
export const ORDER_CODE_PREFIX = 'EE';

export const MANUAL_PROOFS_PER_DAY = 10;

export const REJECTION_REASONS = [
  'المبلغ ناقص عن المطلوب',
  'لم نجد هذا التحويل لدينا',
  'رقم العملية غير واضح أو غير صحيح',
  'التحويل تم إلى رقم آخر',
] as const;

export const CHECKOUT_PAGE_PATH = '/checkout';
