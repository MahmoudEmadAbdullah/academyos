import { cashDiff, drawerSummary, normalizeDenominations } from './cash-close.util';

describe('تقفيل الخزنة', () => {
  it('المتوقّع من غير الملغى، والفترة من أول إيصال لآخره', () => {
    const at = (h: number) => new Date(Date.UTC(2026, 10, 26, h));
    const summary = drawerSummary([
      { amountMinor: 10000, reversedAt: null, createdAt: at(9) },
      { amountMinor: 5000, reversedAt: at(10), createdAt: at(8) },
      { amountMinor: 2500, reversedAt: null, createdAt: at(12) },
    ]);
    expect(summary).toEqual({ receipts: 3, reversed: 1, expectedMinor: 12500, from: at(8), to: at(12) });
  });

  it('درج فاضي', () => {
    expect(drawerSummary([])).toEqual({ receipts: 0, reversed: 0, expectedMinor: 0, from: null, to: null });
  });

  it('الفرق: مطابق · عجز · زيادة', () => {
    expect(cashDiff(10000, 10000)).toEqual({ diffMinor: 0, kind: 'match' });
    expect(cashDiff(10000, 9500)).toEqual({ diffMinor: -500, kind: 'short' });
    expect(cashDiff(10000, 10200)).toEqual({ diffMinor: 200, kind: 'over' });
  });

  it('الفئات بتتجمع وبتترتّب ومجموعها لازم يساوي المعدود', () => {
    const rows = [
      { valueMinor: 5000, count: 1 },
      { valueMinor: 20000, count: 2 },
      { valueMinor: 5000, count: 1 },
      { valueMinor: 100, count: 0 },
    ];
    expect(normalizeDenominations(rows, 50000)).toEqual([
      { valueMinor: 20000, count: 2 },
      { valueMinor: 5000, count: 2 },
    ]);
    expect(normalizeDenominations(rows, 49900)).toBe('مجموع الفئات لا يساوي المبلغ المعدود');
  });

  it('من غير فئات = null، وقيم غلط مرفوضة', () => {
    expect(normalizeDenominations([], 100)).toBeNull();
    expect(normalizeDenominations(null, 100)).toBeNull();
    expect(normalizeDenominations([{ valueMinor: 0, count: 1 }], 0)).toBe('قيمة فئة غير صالحة');
    expect(normalizeDenominations([{ valueMinor: 100, count: -1 }], 0)).toBe('عدد غير صالح في إحدى الفئات');
    expect(normalizeDenominations([{ valueMinor: 100, count: 1.5 }], 150)).toBe('عدد غير صالح في إحدى الفئات');
  });
});
