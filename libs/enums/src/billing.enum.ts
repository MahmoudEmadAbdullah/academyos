export enum EntitlementKind {
  FEATURE = 'feature',
  LIMIT = 'limit',
  QUOTA = 'quota',
}

export enum PlanKind {
  TRIAL = 'trial',
  PAID = 'paid',
}

export enum PlanKey {
  TRIAL = 'trial',
  NAWA = 'nawa',
  KAYAN = 'kayan',
  SARH = 'sarh',
}

export enum SubscriptionPeriod {
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  YEARLY = 'yearly',
}

export enum SubscriptionStatus {
  TRIALING = 'trialing',
  ACTIVE = 'active',
  REPLACED = 'replaced',
}

export enum SubscriptionSource {
  SYSTEM = 'system',
  ADMIN = 'admin',
  OWNER = 'owner',
  RENEWAL = 'renewal',
}

export enum BillingState {
  TRIALING = 'trialing',
  ACTIVE = 'active',
  EXPIRED = 'expired',
  LEGACY = 'legacy',
}

export enum BillingErrorCode {
  FEATURE_NOT_AVAILABLE = 'FEATURE_NOT_AVAILABLE',
  LIMIT_REACHED = 'LIMIT_REACHED',
  QUOTA_EXHAUSTED = 'QUOTA_EXHAUSTED',
  SUBSCRIPTION_REQUIRED = 'SUBSCRIPTION_REQUIRED',
  INSUFFICIENT_BALANCE = 'INSUFFICIENT_BALANCE',
  PROMO_CODE_INVALID = 'PROMO_CODE_INVALID',
}

export enum PromoDiscountKind {
  PERCENT = 'percent',
  FIXED = 'fixed',
}

export enum WalletDirection {
  CREDIT = 'credit',
  DEBIT = 'debit',
}

export enum WalletReason {
  TOP_UP = 'top_up',
  SUBSCRIPTION = 'subscription',
  REVERSAL = 'reversal',
  QUOTA_PACK = 'quota_pack',
  ADMIN_CREDIT = 'admin_credit',
  ADMIN_DEBIT = 'admin_debit',
  AFFILIATE = 'affiliate',
}

export enum TransferMethodKind {
  WALLET = 'wallet',
  INSTAPAY = 'instapay',
  BANK = 'bank',
}

export enum TopUpStatus {
  AWAITING_REVIEW = 'awaiting_review',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

export enum TopUpPurpose {
  WALLET = 'wallet',
  SUBSCRIPTION = 'subscription',
}

export enum PaymentSource {
  GATEWAY = 'gateway',
  TRANSFER = 'transfer',
  ADMIN = 'admin',
}

export enum PaymentPurpose {
  WALLET = 'wallet',
  SUBSCRIPTION = 'subscription',
  QUOTA_PACK = 'quota_pack',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

export enum PaymentMethod {
  CARD = 'card',
  WALLET = 'wallet',
  KIOSK = 'kiosk',
  TRANSFER = 'transfer',
  OFFLINE = 'offline',
  COMPLIMENTARY = 'complimentary',
}

export enum BillingGatewayKey {
  PAYMOB = 'paymob',
}

export enum PaymentEventChannel {
  WEBHOOK = 'webhook',
  RETURN = 'return',
  INQUIRY = 'inquiry',
}

export enum PaymentEventOutcome {
  APPLIED = 'applied',
  DUPLICATE = 'duplicate',
  AMOUNT_MISMATCH = 'amount_mismatch',
  UNKNOWN_PAYMENT = 'unknown_payment',
  IGNORED = 'ignored',
  REJECTED = 'rejected',
}

export enum EntitlementTextScope {
  ENTITLEMENT = 'entitlement',
  GROUP = 'group',
}

export enum PromoState {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SCHEDULED = 'scheduled',
  EXPIRED = 'expired',
  EXHAUSTED = 'exhausted',
}

export enum QuoteKind {
  NEW = 'new',
  RENEW = 'renew',
  UPGRADE = 'upgrade',
  SCHEDULED = 'scheduled',
}
