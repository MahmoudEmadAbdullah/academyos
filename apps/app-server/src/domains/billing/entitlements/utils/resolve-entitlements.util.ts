import { ENTITLEMENTS, ENTITLEMENT_KEYS, EntitlementKey, EntitlementValue, EntitlementValues, TRIAL_DAYS, isEntitlementKey } from 'src/shared/constants';
import { addMonths } from '../../subscriptions/utils/quote-subscription.util';
import { UNLIMITED } from '@academyos/constants';
import { BillingState, EntitlementKind, SubscriptionStatus } from '@academyos/enums';

const DAY_MS = 24 * 60 * 60 * 1000;

export type ResolvedValues = Record<EntitlementKey, EntitlementValue>;

export interface SubscriptionLike {
  status: SubscriptionStatus;
  startsAt: Date;
  endsAt: Date;
  entitlements: EntitlementValues;
  planSnapshot: { key: string; name: { ar: string; en: string } };
}

export interface OverrideLike {
  key: string;
  value: EntitlementValue;
  expiresAt: Date | null;
}

export interface ResolveBillingInput {
  now: Date;
  subscription: SubscriptionLike | null;
  overrides: OverrideLike[];
  legacy: {
    platformCreatedAt: Date;
    launchAt: Date | null;
    trial: { name: { ar: string; en: string }; entitlements: EntitlementValues } | null;
  };
}

export interface ResolvedBilling {
  state: BillingState;
  active: boolean;
  planKey: string | null;
  planName: { ar: string; en: string } | null;
  startsAt: Date | null;
  endsAt: Date | null;
  values: ResolvedValues;
}

export function resolveBilling(input: ResolveBillingInput): ResolvedBilling {
  const { now, subscription, overrides, legacy } = input;

  if (subscription) {
    const active = subscription.endsAt.getTime() > now.getTime();
    return {
      state: !active
        ? BillingState.EXPIRED
        : subscription.status === SubscriptionStatus.TRIALING
          ? BillingState.TRIALING
          : BillingState.ACTIVE,
      active,
      planKey: subscription.planSnapshot.key,
      planName: subscription.planSnapshot.name,
      startsAt: subscription.startsAt,
      endsAt: subscription.endsAt,
      values: valuesOf(subscription.entitlements, overrides, now),
    };
  }

  if (!legacy.launchAt) {
    return {
      state: BillingState.LEGACY,
      active: true,
      planKey: null,
      planName: null,
      startsAt: null,
      endsAt: null,
      values: unrestricted(),
    };
  }

  const startsAt = new Date(Math.max(legacy.platformCreatedAt.getTime(), legacy.launchAt.getTime()));
  const endsAt = new Date(startsAt.getTime() + TRIAL_DAYS * DAY_MS);
  const active = endsAt.getTime() > now.getTime();

  return {
    state: active ? BillingState.TRIALING : BillingState.EXPIRED,
    active,
    planKey: legacy.trial ? 'trial' : null,
    planName: legacy.trial?.name ?? null,
    startsAt,
    endsAt,
    values: valuesOf(legacy.trial?.entitlements ?? {}, overrides, now),
  };
}

export function valuesOf(base: EntitlementValues, overrides: OverrideLike[], now: Date): ResolvedValues {
  const live = new Map<string, EntitlementValue>();
  for (const override of overrides) {
    if (!isEntitlementKey(override.key)) continue;
    if (override.expiresAt && override.expiresAt.getTime() <= now.getTime()) continue;
    live.set(override.key, override.value);
  }

  const values = {} as ResolvedValues;
  for (const key of ENTITLEMENT_KEYS) {
    values[key] = normalize(key, live.get(key) ?? base[key]);
  }
  return values;
}

function normalize(key: EntitlementKey, value: EntitlementValue | undefined): EntitlementValue {
  const definition = ENTITLEMENTS[key];
  if (definition.kind === EntitlementKind.FEATURE) {
    return typeof value === 'boolean' ? value : definition.fallback;
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) return definition.fallback;
  return value < 0 ? UNLIMITED : Math.floor(value);
}

function unrestricted(): ResolvedValues {
  const values = {} as ResolvedValues;
  for (const key of ENTITLEMENT_KEYS) {
    values[key] = ENTITLEMENTS[key].kind === EntitlementKind.FEATURE ? true : UNLIMITED;
  }
  return values;
}

export function isOpen(value: EntitlementValue): boolean {
  return typeof value === 'boolean' ? value : value !== 0;
}

export function hasRoom(limit: number, used: number, delta = 1): boolean {
  return limit === UNLIMITED || used + delta <= limit;
}

export interface QuotaCycle {
  start: Date;
  resetsAt: Date;
}

export function quotaCycle(now: Date, billing: { startsAt: Date | null; endsAt: Date | null }): QuotaCycle {
  const anchor = billing.startsAt;
  if (!anchor || anchor.getTime() > now.getTime()) {
    return {
      start: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)),
      resetsAt: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)),
    };
  }

  let months = (now.getUTCFullYear() - anchor.getUTCFullYear()) * 12 + now.getUTCMonth() - anchor.getUTCMonth();
  if (addMonths(anchor, months).getTime() > now.getTime()) months -= 1;
  const start = addMonths(anchor, months);
  const next = addMonths(anchor, months + 1);
  const resetsAt = billing.endsAt && billing.endsAt.getTime() < next.getTime() ? billing.endsAt : next;
  return { start, resetsAt };
}
