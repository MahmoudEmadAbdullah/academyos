import type {
  CouponKind as CouponKindEnum,
  EnumKey,
  OfferScope as OfferScopeEnum,
  OrderStatus as OrderStatusEnum,
  PaymentProviderKey as PaymentProviderKeyEnum,
  PaymentProviderKind as PaymentProviderKindEnum,
  ProofStatus,
} from "@academyos/enums";

export type OfferScope = EnumKey<typeof OfferScopeEnum>;

export type Offer = {
  _id: string;
  scid: string;
  title: string;
  scope: OfferScope;
  course: { _id: string; title: string; slug: string } | null;
  courses: { _id: string; title: string; slug: string }[];
  priceMinor: number;
  earlyPriceMinor: number | null;
  earlyEndsAt: string | null;
  currentPriceMinor: number;
  durationDays: number | null;
  active: boolean;
  position: number;
};

export type PaymentProviderKey = EnumKey<typeof PaymentProviderKeyEnum>;
export type PaymentProviderKind = EnumKey<typeof PaymentProviderKindEnum>;

export type ProviderField = {
  key: string;
  label: string;
  type: "text" | "secret" | "textarea" | "select";
  required: boolean;
  placeholder: string | null;
  help: string | null;
  options: { value: string; label: string }[] | null;
  ltr: boolean;
  public: boolean;
};

export type PaymentInstallation = {
  _id: string;
  scid: string;
  provider: PaymentProviderKey;
  label: string | null;
  values: { key: string; value: string }[];
  secrets: { key: string; hint: string }[];
  configured: boolean;
  enabled: boolean;
  position: number;
  lastTestedAt: string | null;
  lastTestOk: boolean | null;
  lastTestError: string | null;
  lastWebhookAt: string | null;
  webhookUrl: string | null;
  returnUrl: string | null;
};

export type PaymentProvider = {
  key: PaymentProviderKey;
  kind: PaymentProviderKind;
  name: string;
  tagline: string;
  description: string;
  markets: string[];
  currencies: string[] | null;
  brandColor: string;
  brandMark: string;
  logo: string;
  fields: ProviderField[];
  setupSteps: string[];
  singleton: boolean;
  installations: PaymentInstallation[];
};

export type OrderStatus = EnumKey<typeof OrderStatusEnum>;

export type ManualProof = {
  _id: string;
  senderNumber: string;
  reference: string | null;
  amountMinor: number | null;
  note: string | null;
  status: EnumKey<typeof ProofStatus>;
  createdAt: string;
  reviewedAt: string | null;
  receiptUrl: string | null;
};

export type Order = {
  _id: string;
  scid: string;
  code: string;
  status: OrderStatus;
  snapshot: {
    title: string;
    scope: OfferScope;
    courseTitle: string | null;
    courseTitles: string[];
    durationDays: number | null;
    amountMinor: number;
    currency: string;
  };
  method: { provider: PaymentProviderKey; kind: PaymentProviderKind; name: string; brandColor: string; brandMark: string; logo: string };
  student: { _id: string; name: string; email: string | null; phone: string | null } | null;
  proof: ManualProof | null;
  expiresAt: string;
  paidAt: string | null;
  rejectionReason: string | null;
  refundReason: string | null;
  createdAt: string;
};

export type OrderEvent = { at: string; kind: string; note: string | null };

export type OrdersSummary = {
  awaitingReview: number;
  paidCount: number;
  revenue30dMinor: number;
  currency: string | null;
};

export type CouponKind = EnumKey<typeof CouponKindEnum>;

export type Coupon = {
  _id: string;
  code: string;
  kind: CouponKind;
  value: number;
  offers: { _id: string; title: string }[];
  maxUses: number | null;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  usedCount: number;
  discountMinor: number;
  revenueMinor: number;
  createdAt: string;
};
