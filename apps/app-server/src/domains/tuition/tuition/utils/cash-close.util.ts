import { TUITION_CASH } from 'src/shared/constants';

export type DrawerPayment = { amountMinor: number; reversedAt: Date | null | undefined; createdAt?: Date };
export type Denomination = { valueMinor: number; count: number };

export function drawerSummary(payments: DrawerPayment[]) {
  let expectedMinor = 0;
  let reversed = 0;
  let from: Date | null = null;
  let to: Date | null = null;
  for (const row of payments) {
    if (row.reversedAt) reversed += 1;
    else expectedMinor += row.amountMinor;
    const at = row.createdAt ? new Date(row.createdAt) : null;
    if (at && (!from || at < from)) from = at;
    if (at && (!to || at > to)) to = at;
  }
  return { receipts: payments.length, reversed, expectedMinor, from, to };
}

export function cashDiff(expectedMinor: number, countedMinor: number): { diffMinor: number; kind: 'match' | 'short' | 'over' } {
  const diffMinor = countedMinor - expectedMinor;
  return { diffMinor, kind: diffMinor === 0 ? 'match' : diffMinor < 0 ? 'short' : 'over' };
}

export function normalizeDenominations(rows: Denomination[] | null | undefined, countedMinor: number): Denomination[] | null | string {
  if (!rows?.length) return null;
  if (rows.length > TUITION_CASH.denominations) return 'عدد فئات العدّ أكبر من المسموح';
  const merged = new Map<number, number>();
  for (const row of rows) {
    if (!Number.isInteger(row.valueMinor) || row.valueMinor <= 0) return 'قيمة فئة غير صالحة';
    if (!Number.isInteger(row.count) || row.count < 0 || row.count > TUITION_CASH.maxPieces) return 'عدد غير صالح في إحدى الفئات';
    merged.set(row.valueMinor, (merged.get(row.valueMinor) ?? 0) + row.count);
  }
  const clean = [...merged.entries()].filter(([, count]) => count > 0).map(([valueMinor, count]) => ({ valueMinor, count })).sort((a, b) => b.valueMinor - a.valueMinor);
  const total = clean.reduce((sum, row) => sum + row.valueMinor * row.count, 0);
  if (total !== countedMinor) return 'مجموع الفئات لا يساوي المبلغ المعدود';
  return clean.length ? clean : null;
}
