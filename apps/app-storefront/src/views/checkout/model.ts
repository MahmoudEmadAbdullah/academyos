import { notFound, redirect } from 'next/navigation';
import { getStoreOffers, previewCoupon } from '@/lib/commerce';
import { getI18n } from '@/lib/i18n/current';
import { getStoreCourse } from '@/lib/courses';
import { ACCOUNT_PHONE_SLUG, checkoutHref, loginHref } from '@/lib/routes';
import type { readStudent } from '@/lib/student-session';
import { onSale } from '@/lib/live-price';

type Student = Awaited<ReturnType<typeof readStudent>>;

export async function loadCheckoutView(pending: Promise<Student>, query: { course?: string; offer?: string; coupon?: string; e?: string }) {
  const { course: slug = '', offer: offerId = '', coupon: rawCoupon = '', e } = query;
  const couponCode = rawCoupon.trim().slice(0, 40);

  const [student, course, store, { m, f }] = await Promise.all([pending, getStoreCourse(slug), getStoreOffers(slug), getI18n()]);
  if (!student) redirect(loginHref(checkoutHref(slug, offerId, couponCode)));
  if (!student.phone) redirect(ACCOUNT_PHONE_SLUG);
  const offer = store.offers.find((row) => row._id === offerId);
  if (!course || !offer) notFound();

  const gateways = store.methods.filter((method) => method.kind === 'GATEWAY');
  const manual = store.methods.filter((method) => method.kind !== 'GATEWAY');

  const coupon = couponCode ? await previewCoupon(offer._id, couponCode) : null;
  const applied = coupon?.ok ? coupon : null;

  return {
    m,
    f,
    slug,
    courseTitle: course.course.title,
    cover: course.course.cover,
    offer,
    currency: store.currency,
    methods: store.methods,
    gateways,
    manual,
    firstMethod: (gateways[0] ?? manual[0])?._id,
    couponCode,
    coupon,
    applied,
    sale: onSale(offer)
      ? {
          was: f.money(offer.listPriceMinor, store.currency),
          endsAt: offer.saleEndsAt!,
        }
      : null,
    amount: f.money(applied?.amountMinor ?? offer.priceMinor, store.currency),
    covers:
      offer.scope === 'ALL' ? m.checkout.coversAll : offer.scope === 'BUNDLE' ? m.checkout.coversBundle(offer.courses.length) : course.course.title,
    accountName: student.displayName ?? student.fullname,
    error: e,
  };
}

export type CheckoutViewProps = Awaited<ReturnType<typeof loadCheckoutView>>;
