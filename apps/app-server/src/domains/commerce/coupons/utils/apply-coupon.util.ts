import { CouponKind } from '@academyos/enums';

export interface CouponQuote {
  discountMinor: number;
  amountMinor: number;
}

export function applyCoupon(kind: CouponKind, value: number, priceMinor: number): CouponQuote | null {
  if (!(priceMinor > 0) || !(value > 0)) return null;

  const discountMinor = kind === CouponKind.PERCENT ? Math.floor((priceMinor * value) / 100) : Math.floor(value);
  const amountMinor = priceMinor - discountMinor;

  if (discountMinor <= 0 || amountMinor <= 0) return null;
  return { discountMinor, amountMinor };
}
