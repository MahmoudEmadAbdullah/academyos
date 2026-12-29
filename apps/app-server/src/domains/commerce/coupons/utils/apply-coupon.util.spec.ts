import { applyCoupon } from './apply-coupon.util';
import { CouponKind } from '@academyos/enums';

describe('applyCoupon', () => {
  it.each([
    [CouponKind.PERCENT, 20, 25_000, { discountMinor: 5_000, amountMinor: 20_000 }],
    [CouponKind.PERCENT, 33, 9_999, { discountMinor: 3_299, amountMinor: 6_700 }],
    [CouponKind.FIXED, 5_000, 25_000, { discountMinor: 5_000, amountMinor: 20_000 }],
    [CouponKind.PERCENT, 95, 100, { discountMinor: 95, amountMinor: 5 }],
  ])('%s %d على %d', (kind, value, price, expected) => {
    expect(applyCoupon(kind, value, price)).toEqual(expected);
  });

  it.each([
    ['مبلغ ثابت يساوي السعر', CouponKind.FIXED, 25_000, 25_000],
    ['مبلغ ثابت أكبر من السعر', CouponKind.FIXED, 30_000, 25_000],
    ['نسبة بتطلع خصمًا صفرًا', CouponKind.PERCENT, 1, 50],
    ['قيمة صفر', CouponKind.PERCENT, 0, 25_000],
    ['سعر صفر', CouponKind.PERCENT, 20, 0],
  ])('%s ← مرفوض', (_label, kind, value, price) => {
    expect(applyCoupon(kind, value, price)).toBeNull();
  });
});
