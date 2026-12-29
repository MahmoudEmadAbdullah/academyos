export type TuitionKind = 'monthly' | 'session';

export interface ChargeLike {
  amountMinor: number;
  discountMinor: number;
  paidMinor: number;
  needsDecision?: boolean;
}

export type ChargeState = 'decision' | 'waived' | 'paid' | 'partial' | 'due';

export const chargeDue = (charge: ChargeLike) => Math.max(0, charge.amountMinor - charge.discountMinor);
export const chargeRemaining = (charge: ChargeLike) => Math.max(0, chargeDue(charge) - charge.paidMinor);

export function chargeState(charge: ChargeLike): ChargeState {
  const due = chargeDue(charge);
  if (charge.needsDecision && charge.paidMinor === 0) return 'decision';
  if (due === 0) return 'waived';
  if (charge.paidMinor >= due) return 'paid';
  if (charge.paidMinor > 0) return 'partial';
  return 'due';
}

export function discountError(charge: ChargeLike, discountMinor: number): 'invalid' | 'below_paid' | null {
  if (!Number.isInteger(discountMinor) || discountMinor < 0 || discountMinor > charge.amountMinor) return 'invalid';
  if (charge.amountMinor - discountMinor < charge.paidMinor) return 'below_paid';
  return null;
}

export function allocatePayment<T extends ChargeLike & { id: string }>(
  charges: T[],
  amountMinor: number,
): { allocations: { id: string; amountMinor: number }[]; leftover: number } {
  let left = Math.floor(amountMinor);
  const allocations: { id: string; amountMinor: number }[] = [];
  for (const charge of charges) {
    if (left <= 0) break;
    if (chargeState(charge) === 'decision') continue;
    const take = Math.min(left, chargeRemaining(charge));
    if (take > 0) {
      allocations.push({ id: charge.id, amountMinor: take });
      left -= take;
    }
  }
  return { allocations, leftover: left };
}

export const cairoMonth = (date: Date): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit' }).format(date).slice(0, 7);

export const isMonth = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

export function monthDays(month: string): { first: string; last: string } {
  const [year, mon] = month.split('-').map(Number);
  const last = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  return { first: `${month}-01`, last: `${month}-${String(last).padStart(2, '0')}` };
}

export function midMonthJoin(joinedOn: string | null, month: string): string | null {
  if (!joinedOn) return null;
  const { first, last } = monthDays(month);
  return joinedOn > first && joinedOn <= last ? joinedOn : null;
}

export const monthlyChargeKey = (student: string, course: string, group: string | null, month: string) =>
  `m:${student}:${course}:${group ?? '-'}:${month}`;
export const sessionChargeKey = (student: string, session: string) => `s:${student}:${session}`;
