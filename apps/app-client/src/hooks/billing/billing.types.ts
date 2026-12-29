import type {
  BillingState as BillingStateEnum,
  EntitlementKind as EntitlementKindEnum,
  EnumKey,
  PaymentMethod as PaymentMethodEnum,
  PaymentPurpose,
  PaymentSource,
  PaymentStatus as PaymentStatusEnum,
  PlanKind,
  QuoteKind,
  SubscriptionPeriod,
  TopUpPurpose,
  TopUpStatus as TopUpStatusEnum,
  TransferMethodKind,
  WalletDirection,
  WalletReason,
} from "@academyos/enums";

export { UNLIMITED } from "@academyos/constants";

export type LocalizedText = { ar: string; en: string };

export type BillingState = EnumKey<typeof BillingStateEnum>;
export type BillingPeriod = EnumKey<typeof SubscriptionPeriod>;
export type EntitlementKind = EnumKey<typeof EntitlementKindEnum>;

export const BILLING_PERIODS: BillingPeriod[] = ["MONTHLY", "QUARTERLY", "YEARLY"];

export type PlatformSubscription = {
  state: BillingState;
  active: boolean;
  expired: boolean;
  planKey: string | null;
  planName: LocalizedText | null;
  startsAt: string | null;
  endsAt: string | null;
  isOwner: boolean;
  period: BillingPeriod | null;
  priceMinor: number | null;
  autoRenew: boolean;
  nextPlanKey: string | null;
  nextPlanPeriod: BillingPeriod | null;
};

export type Entitlement = {
  key: string;
  kind: EntitlementKind;
  group: string;
  groupLabel: LocalizedText;
  unit: string | null;
  enabled: boolean | null;
  limit: number | null;
  used: number | null;
  extra: number | null;
  label: LocalizedText;
};

export type BillingPlan = {
  key: string;
  kind: EnumKey<typeof PlanKind>;
  recommended: boolean;
  name: LocalizedText;
  description: LocalizedText;
  features: LocalizedText[];
  prices: Record<Lowercase<BillingPeriod>, number> | null;
  entitlements: Entitlement[];
};

export type SubscriptionQuote = {
  kind: EnumKey<typeof QuoteKind>;
  priceMinor: number;
  creditMinor: number;
  totalMinor: number;
  discountMinor: number;
  promoCode: string | null;
  startsAt: string;
  endsAt: string;
  balanceMinor: number;
  shortfallMinor: number;
};

export type AtlasCredits = {
  limit: number;
  used: number;
  extra: number;
  remaining: number | null;
  resetsAt: string;
  tokensPerCredit: number;
};

export type QuotaPack = { key: string; entitlement: string; name: LocalizedText; amount: number; priceMinor: number };

export type Wallet = { balanceMinor: number; currency: string };

export type WalletTransaction = {
  _id: string;
  direction: EnumKey<typeof WalletDirection>;
  reason: EnumKey<typeof WalletReason>;
  amountMinor: number;
  balanceAfterMinor: number | null;
  note: string;
  createdAt: string;
};

export type TransferMethod = {
  _id: string;
  kind: EnumKey<typeof TransferMethodKind>;
  number: string;
  holderName: string;
  label: LocalizedText;
  instructions: LocalizedText;
};

export type TopUpStatus = EnumKey<typeof TopUpStatusEnum>;

export type BillingGatewayKey = "PAYMOB";
export type PaymentMethod = EnumKey<typeof PaymentMethodEnum>;
export type PaymentStatus = EnumKey<typeof PaymentStatusEnum>;

export type BillingGateway = { key: BillingGatewayKey; name: string; methods: PaymentMethod[] };

export type GatewayPaymentQuote = { amountMinor: number; feeMinor: number; totalMinor: number; currency: string };

export type BillingPayment = {
  _id: string;
  source: EnumKey<typeof PaymentSource>;
  purpose: EnumKey<typeof PaymentPurpose>;
  status: PaymentStatus;
  method: PaymentMethod | null;
  provider: BillingGatewayKey | null;
  amountMinor: number;
  feeMinor: number;
  totalMinor: number;
  currency: string;
  planKey: string | null;
  period: BillingPeriod | null;
  promoCode: string | null;
  subscribed: boolean;
  pack: { key: string; name: LocalizedText; amount: number } | null;
  packAdded: boolean;
  settled: boolean;
  failureReason: string | null;
  fulfillmentError: string | null;
  checkoutUrl: string | null;
  expiresAt: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type TopUpRequest = {
  _id: string;
  amountMinor: number;
  approvedMinor: number | null;
  status: TopUpStatus;
  purpose: EnumKey<typeof TopUpPurpose>;
  senderNumber: string;
  reference: string | null;
  rejectReason: string | null;
  planKey: string | null;
  methodNumber: string;
  methodLabel: LocalizedText;
  createdAt: string;
  reviewedAt: string | null;
};

export const daysUntil = (iso: string | null, now = Date.now()): number =>
  iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 86_400_000)) : 0;

export const planLabel = (name: LocalizedText | null | undefined): string => {
  if (!name) return "";
  const ar = name.ar?.trim();
  const en = name.en?.trim();
  return ar && en && ar !== en ? `${ar} - ${en}` : ar || en || "";
};

export const pick = (text: LocalizedText | null | undefined, locale: string): string =>
  text ? (locale === "en" ? text.en || text.ar : text.ar || text.en) : "";
