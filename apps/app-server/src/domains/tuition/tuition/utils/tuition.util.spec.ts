import { allocatePayment, chargeRemaining, chargeState, discountError, midMonthJoin, monthDays, monthlyChargeKey } from './tuition.util';

const C = (amountMinor: number, paidMinor = 0, discountMinor = 0, needsDecision = false) => ({ amountMinor, paidMinor, discountMinor, needsDecision });

describe('chargeState', () => {
  it('من الأرقام', () => {
    expect(chargeState(C(10000))).toBe('due');
    expect(chargeState(C(10000, 4000))).toBe('partial');
    expect(chargeState(C(10000, 10000))).toBe('paid');
    expect(chargeState(C(10000, 6000, 4000))).toBe('paid');
    expect(chargeState(C(10000, 0, 10000))).toBe('waived');
    expect(chargeState(C(10000, 0, 0, true))).toBe('decision');
  });
  it('الباقي مابينزلش تحت الصفر', () => {
    expect(chargeRemaining(C(10000, 12000))).toBe(0);
    expect(chargeRemaining(C(10000, 2000, 3000))).toBe(5000);
  });
});

describe('discountError', () => {
  it('من صفر للمبلغ كله، ومش تحت المدفوع', () => {
    expect(discountError(C(10000), 0)).toBeNull();
    expect(discountError(C(10000), 10000)).toBeNull();
    expect(discountError(C(10000), 10001)).toBe('invalid');
    expect(discountError(C(10000), -1)).toBe('invalid');
    expect(discountError(C(10000), 12.5)).toBe('invalid');
    expect(discountError(C(10000, 8000), 3000)).toBe('below_paid');
    expect(discountError(C(10000, 8000), 2000)).toBeNull();
  });
});

describe('allocatePayment', () => {
  const rows = [
    { id: 'a', ...C(10000, 4000) },
    { id: 'b', ...C(5000, 0, 0, true) },
    { id: 'c', ...C(3000) },
  ];
  it('بالترتيب، ويتخطّى اللي مستنّي قرار', () => {
    expect(allocatePayment(rows, 7000)).toEqual({ allocations: [{ id: 'a', amountMinor: 6000 }, { id: 'c', amountMinor: 1000 }], leftover: 0 });
  });
  it('الزيادة leftover', () => {
    expect(allocatePayment(rows, 10000).leftover).toBe(1000);
  });
});

describe('midMonthJoin', () => {
  it('في نصّ الشهر بس', () => {
    expect(midMonthJoin('2026-11-15', '2026-11')).toBe('2026-11-15');
    expect(midMonthJoin('2026-11-01', '2026-11')).toBeNull();
    expect(midMonthJoin('2026-10-20', '2026-11')).toBeNull();
    expect(midMonthJoin(null, '2026-11')).toBeNull();
  });
  it('حدود الشهر', () => {
    expect(monthDays('2026-02')).toEqual({ first: '2026-02-01', last: '2026-02-28' });
    expect(monthDays('2028-02').last).toBe('2028-02-29');
  });
  it('المفتاح', () => {
    expect(monthlyChargeKey('s', 'c', null, '2026-11')).toBe('m:s:c:-:2026-11');
  });
});
