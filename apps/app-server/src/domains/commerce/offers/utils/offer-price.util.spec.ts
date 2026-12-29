import { offerPrice } from './offer-price.util';

const NOW = new Date('2026-10-17T12:00:00Z');
const later = new Date('2026-10-20T12:00:00Z');
const earlier = new Date('2026-10-16T12:00:00Z');

describe('offerPrice', () => {
  it('من غير سعر مبكّر = السعر الأصلي', () => {
    expect(offerPrice({ priceMinor: 50000 }, NOW)).toEqual({ priceMinor: 50000, listPriceMinor: 50000, earlyEndsAt: null });
  });

  it('السعر المبكّر قبل نهايته = هو الساري والأصلي مشطوب', () => {
    expect(offerPrice({ priceMinor: 50000, earlyPriceMinor: 35000, earlyEndsAt: later }, NOW)).toEqual({
      priceMinor: 35000,
      listPriceMinor: 50000,
      earlyEndsAt: later,
    });
  });

  it('بعد النهاية بيرجع الأصلي لوحده', () => {
    expect(offerPrice({ priceMinor: 50000, earlyPriceMinor: 35000, earlyEndsAt: earlier }, NOW).priceMinor).toBe(50000);
  });

  it('لحظة النهاية بالظبط = انتهى', () => {
    expect(offerPrice({ priceMinor: 50000, earlyPriceMinor: 35000, earlyEndsAt: NOW }, NOW).earlyEndsAt).toBeNull();
  });

  it('مبكّر مش أقل من الأصلي مابيتعرضش', () => {
    expect(offerPrice({ priceMinor: 30000, earlyPriceMinor: 35000, earlyEndsAt: later }, NOW).priceMinor).toBe(30000);
    expect(offerPrice({ priceMinor: 30000, earlyPriceMinor: 30000, earlyEndsAt: later }, NOW).earlyEndsAt).toBeNull();
  });

  it('سعر من غير تاريخ أو صفر = مابيتطبّقش', () => {
    expect(offerPrice({ priceMinor: 50000, earlyPriceMinor: 35000, earlyEndsAt: null }, NOW).priceMinor).toBe(50000);
    expect(offerPrice({ priceMinor: 50000, earlyPriceMinor: 0, earlyEndsAt: later }, NOW).priceMinor).toBe(50000);
  });
});
