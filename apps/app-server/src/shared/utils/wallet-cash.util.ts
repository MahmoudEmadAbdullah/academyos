import { WalletDirection, WalletReason } from '@academyos/enums';

export interface LedgerMove {
  id: string;
  direction: WalletDirection;
  reason: WalletReason;
  amountMinor: number;
  ref?: { kind: string; id: string } | null;
}

const CASH_CREDITS: ReadonlySet<WalletReason> = new Set([WalletReason.TOP_UP]);

const refKey = (move: LedgerMove) => (move.ref ? `${move.ref.kind}:${move.ref.id}` : null);

export function cashFundedPart(moves: LedgerMove[], chargeId: string): number {
  let cash = 0;
  let other = 0;
  const taken = new Map<string, { cash: number; other: number }>();

  for (const move of moves) {
    const amount = Math.max(0, Math.floor(move.amountMinor));
    if (move.direction === WalletDirection.CREDIT) {
      if (move.reason === WalletReason.REVERSAL) {
        const key = refKey(move);
        const source = key ? taken.get(key) : undefined;
        if (source) {
          const backCash = Math.min(amount, source.cash);
          cash += backCash;
          other += amount - backCash;
          taken.delete(key!);
        } else other += amount;
      } else if (CASH_CREDITS.has(move.reason)) cash += amount;
      else other += amount;
      continue;
    }

    const fromCash = Math.min(cash, amount);
    cash -= fromCash;
    const fromOther = Math.min(other, amount - fromCash);
    other -= fromOther;
    const key = refKey(move);
    if (key) taken.set(key, { cash: fromCash, other: fromOther });
    if (move.id === chargeId) return fromCash;
  }
  return 0;
}
