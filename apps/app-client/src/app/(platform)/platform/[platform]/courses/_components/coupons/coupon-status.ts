import type { Coupon } from "@/lib/types/commerce";

export type CouponStatus = "live" | "scheduled" | "paused" | "expired" | "exhausted";

export function couponStatus(coupon: Coupon, now: number): CouponStatus {
  if (!coupon.active) return "paused";
  if (coupon.startsAt && new Date(coupon.startsAt).getTime() > now) return "scheduled";
  if (coupon.endsAt && new Date(coupon.endsAt).getTime() <= now) return "expired";
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) return "exhausted";
  return "live";
}

export function previewDiscount(kind: Coupon["kind"], value: number, priceMinor: number): number | null {
  const discount = kind === "PERCENT" ? Math.floor((priceMinor * value) / 100) : Math.floor(value);
  return discount > 0 && priceMinor - discount > 0 ? discount : null;
}
