import { cache } from 'react';
import { ApiError, gql } from './api';
import { resolveHost } from './host';
import { MY_ORDERS, PREVIEW_COUPON, STORE_OFFERS, STORE_ORDER, STORE_PLANS, SYNC_ORDER } from './queries';
import { studentRequest } from './student-session';
import { getI18n } from './i18n/current';
import { errorText } from './i18n/errors';
import type { Messages } from './i18n/messages';
import { livePrice } from './live-price';
import type {
  EnumKey,
  OfferScope as OfferScopeEnum,
  OrderStatus as OrderStatusEnum,
  PaymentProviderKind,
} from '@academyos/enums';

export type OfferScope = EnumKey<typeof OfferScopeEnum>;

export interface StoreOffer {
  _id: string;
  title: string;
  scope: OfferScope;
  priceMinor: number;
  listPriceMinor: number;
  saleEndsAt: string | null;
  durationDays: number | null;
  course: { title: string; slug: string } | null;
  courses: { title: string; slug: string }[];
}

export interface StoreMethod {
  _id: string;
  provider: string;
  kind: EnumKey<typeof PaymentProviderKind>;
  name: string;
  label: string | null;
  tagline: string;
  brandColor: string;
  brandMark: string;
  logo: string;
}

export const coversLabel = (snapshot: StoreOrder['snapshot'], m: Messages): string =>
  snapshot.scope === 'ALL'
    ? m.orders.coversAll
    : snapshot.scope === 'BUNDLE'
      ? snapshot.courseTitles.join(' · ') || snapshot.title
      : (snapshot.courseTitle ?? snapshot.title);

export type OrderStatus = EnumKey<typeof OrderStatusEnum>;

export interface StoreOrder {
  code: string;
  status: OrderStatus;
  snapshot: {
    title: string;
    scope: OfferScope;
    courseTitle: string | null;
    courseTitles: string[];
    durationDays: number | null;
    amountMinor: number;
    currency: string;
    couponCode: string | null;
    discountMinor: number;
  };
  method: Pick<StoreMethod, 'provider' | 'kind' | 'name' | 'brandColor' | 'brandMark' | 'logo'>;
  proof: {
    senderNumber: string;
    reference: string | null;
    amountMinor: number | null;
    status: string;
    createdAt: string;
  } | null;
  expiresAt: string;
  paidAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

export interface OrderView {
  order: StoreOrder;
  instructions: {
    key: string;
    label: string;
    value: string;
    ltr: boolean;
    multiline: boolean;
  }[];
  rejectedProofs: number;
}

export const getStoreOffers = cache(async (slug: string) => {
  const [host, { content: locale }] = await Promise.all([resolveHost(), getI18n()]);
  try {
    const data = await gql<{
      storeOffers: {
        offers: StoreOffer[];
        methods: StoreMethod[];
        currency: string | null;
      };
    }>(STORE_OFFERS, { variables: { host, slug, locale }, revalidate: 60 });
    return {
      ...data.storeOffers,
      offers: data.storeOffers.offers.map((offer) => livePrice(offer)),
    };
  } catch {
    return { offers: [], methods: [], currency: null };
  }
});

export const getStorePlans = cache(async () => {
  const [host, { content: locale }] = await Promise.all([resolveHost(), getI18n()]);
  try {
    const data = await gql<{
      storePlans: {
        offers: StoreOffer[];
        methods: StoreMethod[];
        currency: string | null;
      };
    }>(STORE_PLANS, { variables: { host, locale }, revalidate: 60 });
    return {
      ...data.storePlans,
      offers: data.storePlans.offers.map((offer) => livePrice(offer)),
    };
  } catch {
    return { offers: [], methods: [], currency: null };
  }
});

export async function getStoreOrder(code: string, sync: boolean): Promise<OrderView | null> {
  const host = await resolveHost();
  try {
    if (sync) {
      const data = await studentRequest<{ syncOrder: OrderView }>(SYNC_ORDER, {
        host,
        code,
      });
      return data.syncOrder;
    }
    const data = await studentRequest<{ storeOrder: OrderView }>(STORE_ORDER, {
      host,
      code,
    });
    return data.storeOrder;
  } catch (error) {
    if (error instanceof ApiError && (error.statusCode === 404 || error.code === 'NOT_FOUND')) return null;
    throw error;
  }
}

export type CouponPreview = { ok: true; code: string; discountMinor: number; amountMinor: number } | { ok: false; message: string };

export async function previewCoupon(offer: string, code: string): Promise<CouponPreview> {
  const [host, { m, locale }] = await Promise.all([resolveHost(), getI18n()]);
  try {
    const data = await studentRequest<{
      previewCoupon: {
        code: string;
        discountMinor: number;
        amountMinor: number;
      };
    }>(PREVIEW_COUPON, { input: { host, offer, code } });
    return { ok: true, ...data.previewCoupon };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof ApiError && /^COUPON_/.test(error.code ?? '') ? errorText(m, locale, error) : m.errors.couponCheck,
    };
  }
}

export async function getMyOrders(): Promise<StoreOrder[]> {
  const host = await resolveHost();
  try {
    const data = await studentRequest<{ myOrders: { orders: StoreOrder[] } }>(MY_ORDERS, { host });
    return data.myOrders.orders;
  } catch {
    return [];
  }
}
