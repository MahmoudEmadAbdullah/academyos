import { endOfCairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { cairoMonth, chargeState, type ChargeLike, monthDays } from './tuition.util';

export type Billing = 'group' | 'once' | 'forever' | 'monthly' | 'free';
export type SubscriptionStateKey = 'active' | 'grace' | 'overdue' | 'frozen' | 'ended' | 'cancelled' | 'scheduled';

const DAY_MS = 86_400_000;

export interface FreezeLike {
  from: string;
  until: string;
}

export interface SubscriptionLike {
  _id?: unknown;
  billing: Billing;
  priceMinor: number;
  discountPercent: number;
  installments: { dueOn: string; amountMinor: number }[];
  startsOn: string;
  endsOn: string | null;
  freezes: FreezeLike[];
  cancelledAt: Date | null;
}

export interface AccessCharge extends ChargeLike {
  month: string | null;
  dueOn?: string | null;
  createdAt?: Date | null;
}

export const isSettled = (charge: ChargeLike) => ['paid', 'waived'].includes(chargeState(charge));

export const nextMonth = (month: string): string => {
  const [year, mon] = month.split('-').map(Number);
  return new Date(Date.UTC(year, mon, 1)).toISOString().slice(0, 7);
};

export function monthsBetween(from: string, to: string, cap = 120): string[] {
  const months: string[] = [];
  for (let month = from; month <= to && months.length < cap; month = nextMonth(month)) months.push(month);
  return months;
}

export const isFrozen = (month: string, freezes: FreezeLike[]) => freezes.some((row) => row.from <= month && month <= row.until);

const startOfMonth = (month: string) => startOfCairoDay(monthDays(month).first);
const endOfMonth = (month: string) => endOfCairoDay(monthDays(month).last);
const plusDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);
const minDate = (a: Date | null, b: Date | null): Date | null => (a === null ? b : b === null ? a : a < b ? a : b);

export const percentOff = (amountMinor: number, percent: number) =>
  Math.min(amountMinor, Math.max(0, Math.round((amountMinor * Math.min(Math.max(percent, 0), 100)) / 100)));

export interface PlannedCharge {
  key: string;
  kind: 'monthly' | 'once';
  month: string;
  dueOn: string | null;
  amountMinor: number;
  discountMinor: number;
}

export function plannedCharges(sub: SubscriptionLike & { _id: unknown }, now: Date, backfill = 12): PlannedCharge[] {
  const id = String(sub._id);
  if (sub.billing === 'once' || sub.billing === 'forever') {
    const rows = sub.installments.length ? sub.installments : [{ dueOn: sub.startsOn, amountMinor: sub.priceMinor }];
    return rows
      .filter((row) => row.amountMinor > 0)
      .map((row, index) => ({
        key: `sub:${id}:i${index + 1}`,
        kind: 'once' as const,
        month: row.dueOn.slice(0, 7),
        dueOn: row.dueOn,
        amountMinor: row.amountMinor,
        discountMinor: percentOff(row.amountMinor, sub.discountPercent),
      }));
  }
  if (sub.billing !== 'monthly' || !(sub.priceMinor > 0)) return [];
  const current = cairoMonth(now);
  const last = sub.cancelledAt ? minMonth(current, cairoMonth(sub.cancelledAt)) : current;
  const ending = sub.endsOn ? minMonth(last, sub.endsOn.slice(0, 7)) : last;
  const months = monthsBetween(sub.startsOn.slice(0, 7), ending).filter((month) => !isFrozen(month, sub.freezes));
  return months.slice(-backfill).map((month) => ({
    key: `sub:${id}:${month}`,
    kind: 'monthly' as const,
    month,
    dueOn: null,
    amountMinor: sub.priceMinor,
    discountMinor: percentOff(sub.priceMinor, sub.discountPercent),
  }));
}

const minMonth = (a: string, b: string) => (a < b ? a : b);

export interface AccessWindow {
  startsAt: Date;
  endsAt: Date | null;
  paidUntil: Date | null;
}

export function subscriptionAccess(sub: SubscriptionLike, charges: AccessCharge[], graceDays: number, now: Date): AccessWindow {
  const start = startOfCairoDay(sub.startsOn);
  const lastDay = sub.endsOn ? endOfCairoDay(sub.endsOn) : null;
  let startsAt = start;
  const freeze = sub.freezes.find((row) => row.from <= cairoMonth(now) && cairoMonth(now) <= row.until);
  if (freeze) startsAt = new Date(Math.max(start.getTime(), startOfMonth(nextMonth(freeze.until)).getTime()));

  let endsAt: Date | null;
  let paidUntil: Date | null;
  if (sub.billing === 'free') {
    endsAt = lastDay;
    paidUntil = lastDay;
  } else if (sub.billing === 'once' || sub.billing === 'forever') {
    const pending = charges
      .filter((row) => !isSettled(row))
      .sort((a, b) => String(a.dueOn ?? a.month ?? '').localeCompare(String(b.dueOn ?? b.month ?? '')))[0];
    if (!pending) {
      endsAt = sub.billing === 'forever' ? null : lastDay;
      paidUntil = endsAt;
    } else {
      const due = pending.dueOn ? endOfCairoDay(pending.dueOn) : start;
      paidUntil = due < start ? start : due;
      endsAt = minDate(plusDays(paidUntil, graceDays), sub.billing === 'once' ? lastDay : null);
    }
  } else {
    const byMonth = new Map<string, boolean>();
    for (const row of charges) if (row.month) byMonth.set(row.month, (byMonth.get(row.month) ?? true) && isSettled(row));
    let paidThrough: string | null = null;
    for (const month of monthsBetween(sub.startsOn.slice(0, 7), nextMonth(nextMonth(cairoMonth(now))), 240)) {
      if (isFrozen(month, sub.freezes) || byMonth.get(month) === true) paidThrough = month;
      else break;
    }
    paidUntil = paidThrough ? endOfMonth(paidThrough) : start;
    endsAt = plusDays(paidUntil, graceDays);
    if (lastDay) endsAt = minDate(endsAt, lastDay);
  }

  if (sub.cancelledAt) {
    const cut = paidUntil && paidUntil > sub.cancelledAt ? paidUntil : sub.cancelledAt;
    endsAt = minDate(endsAt, cut);
  }
  return { startsAt, endsAt, paidUntil };
}

export function subscriptionState(sub: SubscriptionLike, window: AccessWindow, now: Date): SubscriptionStateKey {
  if (sub.cancelledAt && sub.cancelledAt <= now) return 'cancelled';
  if (now < startOfCairoDay(sub.startsOn)) return 'scheduled';
  if (isFrozen(cairoMonth(now), sub.freezes)) return 'frozen';
  if (sub.endsOn && now >= endOfCairoDay(sub.endsOn)) return 'ended';
  if (window.endsAt === null) return 'active';
  if (window.endsAt <= now) return 'overdue';
  if (window.paidUntil && now > window.paidUntil) return 'grace';
  return 'active';
}

export type SessionAccessPolicy = 'clear' | 'member' | 'none';

export function tuitionAccess(
  kind: 'monthly' | 'session',
  charges: AccessCharge[],
  input: { graceDays: number; sessionAccess: SessionAccessPolicy; freezes: FreezeLike[]; now: Date },
): AccessWindow | null {
  const { graceDays, freezes, now } = input;
  const freeze = freezes.find((row) => row.from <= cairoMonth(now) && cairoMonth(now) <= row.until);
  const startsAt = freeze ? startOfMonth(nextMonth(freeze.until)) : new Date(0);

  if (kind === 'session') {
    if (input.sessionAccess === 'none') return null;
    if (input.sessionAccess === 'member') return { startsAt, endsAt: null, paidUntil: null };
    const oldest = charges
      .filter((row) => !isSettled(row))
      .map((row) => row.createdAt ?? (row.month ? startOfMonth(row.month) : now))
      .sort((a, b) => a.getTime() - b.getTime())[0];
    return oldest ? { startsAt, endsAt: plusDays(oldest, graceDays), paidUntil: oldest } : { startsAt, endsAt: null, paidUntil: null };
  }

  const byMonth = new Map<string, boolean>();
  for (const row of charges) if (row.month) byMonth.set(row.month, (byMonth.get(row.month) ?? true) && isSettled(row));
  if (!byMonth.size) return { startsAt, endsAt: null, paidUntil: null };
  const first = [...byMonth.keys()].sort()[0];
  let paidThrough: string | null = null;
  for (const month of monthsBetween(first, nextMonth(nextMonth(cairoMonth(now))), 240)) {
    if (isFrozen(month, freezes) || byMonth.get(month) === true) paidThrough = month;
    else break;
  }
  const paidUntil = paidThrough ? endOfMonth(paidThrough) : startOfMonth(first);
  return { startsAt, endsAt: plusDays(paidUntil, graceDays), paidUntil };
}

export function widerWindow(a: AccessWindow | null, b: AccessWindow | null): AccessWindow | null {
  if (!a) return b;
  if (!b) return a;
  const startsAt = a.startsAt < b.startsAt ? a.startsAt : b.startsAt;
  if (a.endsAt === null || b.endsAt === null) return { startsAt, endsAt: null, paidUntil: null };
  return a.endsAt > b.endsAt ? { ...a, startsAt } : { ...b, startsAt };
}

export function installmentsError(
  installments: { dueOn: string; amountMinor: number }[],
  priceMinor: number,
  startsOn: string,
  endsOn: string | null,
): 'sum' | 'order' | 'range' | 'amount' | null {
  if (!installments.length) return null;
  if (installments.some((row) => !(Number.isInteger(row.amountMinor) && row.amountMinor > 0))) return 'amount';
  if (installments.reduce((sum, row) => sum + row.amountMinor, 0) !== priceMinor) return 'sum';
  for (let index = 1; index < installments.length; index += 1) if (installments[index].dueOn <= installments[index - 1].dueOn) return 'order';
  if (installments[0].dueOn < startsOn || (endsOn && installments[installments.length - 1].dueOn > endsOn)) return 'range';
  return null;
}

export function freezeError(freeze: FreezeLike, existing: FreezeLike[], now: Date, maxMonths: number): 'invalid' | 'past' | 'long' | 'overlap' | null {
  const valid = (month: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
  if (!valid(freeze.from) || !valid(freeze.until) || freeze.until < freeze.from) return 'invalid';
  if (freeze.from < cairoMonth(now)) return 'past';
  if (monthsBetween(freeze.from, freeze.until).length > maxMonths) return 'long';
  if (existing.some((row) => row.from <= freeze.until && freeze.from <= row.until)) return 'overlap';
  return null;
}
