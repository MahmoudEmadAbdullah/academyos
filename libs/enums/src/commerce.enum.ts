export enum OfferScope {
  COURSE = 'course',
  BUNDLE = 'bundle',
  ALL = 'all',
}

export enum CouponKind {
  PERCENT = 'percent',
  FIXED = 'fixed',
}

export enum PaymentProviderKey {
  PAYMOB = 'paymob',
  STRIPE = 'stripe',
  PAYPAL = 'paypal',
  WALLET = 'wallet',
  INSTAPAY = 'instapay',
  BANK_TRANSFER = 'bank_transfer',
}

export enum PaymentProviderKind {
  GATEWAY = 'gateway',
  MANUAL = 'manual',
}

export enum OrderStatus {
  PENDING = 'pending',
  AWAITING_REVIEW = 'awaiting_review',
  PAID = 'paid',
  FAILED = 'failed',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
  REFUNDED = 'refunded',
}

export enum ProofStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}
