import { cashFundedPart } from 'src/shared/utils/wallet-cash.util';
import { AffiliateCommissionState, AffiliatePayoutStatus } from '@academyos/constants';

export function commissionFor(baseMinor: number, rateBps: number): number {
  if (!Number.isFinite(baseMinor) || !Number.isFinite(rateBps) || baseMinor <= 0 || rateBps <= 0) return 0;
  return Math.floor((Math.floor(baseMinor) * Math.floor(rateBps)) / 10_000);
}

export { type LedgerMove } from 'src/shared/utils/wallet-cash.util';

export const commissionBase = cashFundedPart;

export interface CommissionRowLike {
  amountMinor: number;
  holdUntil: Date;
  blocked: boolean;
  reversedAt?: Date | null;
  payoutStatus?: AffiliatePayoutStatus | null;
}

export function commissionState(row: CommissionRowLike, now: Date): AffiliateCommissionState {
  if (row.reversedAt) return 'reversed';
  if (row.payoutStatus === 'paid') return 'paid_out';
  if (row.payoutStatus === 'requested') return 'reserved';
  if (row.blocked) return 'on_hold';
  if (row.holdUntil.getTime() > now.getTime()) return 'pending';
  return 'available';
}

export type CommissionTotals = Record<AffiliateCommissionState, number> & { earned: number };

export function summarizeCommissions(rows: CommissionRowLike[], now: Date): CommissionTotals {
  const totals: CommissionTotals = { pending: 0, available: 0, on_hold: 0, reserved: 0, paid_out: 0, reversed: 0, earned: 0 };
  for (const row of rows) {
    const state = commissionState(row, now);
    totals[state] += row.amountMinor;
    if (state !== 'reversed') totals.earned += row.amountMinor;
  }
  return totals;
}
