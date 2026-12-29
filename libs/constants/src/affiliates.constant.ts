export const AFFILIATE_STATUSES = ['active', 'suspended', 'closed'] as const;

export type AffiliateStatus = (typeof AFFILIATE_STATUSES)[number];

export const AFFILIATE_CODE_PATTERN = /^[A-Z0-9]{4,16}$/;

export const AFFILIATE_REFERRAL_REVIEWS = ['clear', 'flagged', 'rejected'] as const;

export type AffiliateReferralReview = (typeof AFFILIATE_REFERRAL_REVIEWS)[number];

export const AFFILIATE_REFERRAL_FLAGS = ['same_device', 'same_ip'] as const;

export type AffiliateReferralFlag = (typeof AFFILIATE_REFERRAL_FLAGS)[number];

export const AFFILIATE_COMMISSION_KINDS = ['earned', 'clawback'] as const;

export type AffiliateCommissionKind = (typeof AFFILIATE_COMMISSION_KINDS)[number];

export const AFFILIATE_COMMISSION_STATES = ['pending', 'available', 'on_hold', 'reserved', 'paid_out', 'reversed'] as const;

export type AffiliateCommissionState = (typeof AFFILIATE_COMMISSION_STATES)[number];

export const AFFILIATE_REVERSE_REASONS = ['refund', 'fraud', 'admin'] as const;

export type AffiliateReverseReason = (typeof AFFILIATE_REVERSE_REASONS)[number];

export const AFFILIATE_PAYOUT_KINDS = ['cash', 'wallet_credit'] as const;

export type AffiliatePayoutKind = (typeof AFFILIATE_PAYOUT_KINDS)[number];

export const AFFILIATE_PAYOUT_STATUSES = ['requested', 'paid', 'rejected', 'cancelled'] as const;

export type AffiliatePayoutStatus = (typeof AFFILIATE_PAYOUT_STATUSES)[number];

export const AFFILIATE_PAYOUT_METHODS = ['wallet', 'instapay'] as const;

export type AffiliatePayoutMethod = (typeof AFFILIATE_PAYOUT_METHODS)[number];

export const AFFILIATE_PATH = '/affiliate';
