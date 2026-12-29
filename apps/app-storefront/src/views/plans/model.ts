import { getStorePlans, type StoreOffer } from '@/lib/commerce';
import { getI18n } from '@/lib/i18n/current';
import { getStoreCourses } from '@/lib/courses';
import { checkoutHref } from '@/lib/routes';
import { onSale } from '@/lib/live-price';

const SCOPE_ORDER: Record<StoreOffer['scope'], number> = {
  COURSE: 0,
  BUNDLE: 1,
  ALL: 2,
};

const perDay = (offer: StoreOffer): number => offer.priceMinor / (offer.durationDays ?? 5 * 365);

export async function loadPlansView() {
  const [store, courses, { m, f }] = await Promise.all([getStorePlans(), getStoreCourses(), getI18n()]);
  const selling = store.offers.length > 0 && store.methods.length > 0;
  const anyCourse = courses[0]?.slug ?? null;

  const ordered = [...store.offers].sort((a, b) => SCOPE_ORDER[a.scope] - SCOPE_ORDER[b.scope]);
  const best = ordered.length > 1 ? ordered.reduce((min, offer) => (perDay(offer) < perDay(min) ? offer : min)) : null;

  const plans = ordered.map((offer) => {
    const covered = offer.scope === 'COURSE' ? (offer.course ? [offer.course] : []) : offer.scope === 'BUNDLE' ? offer.courses : [];
    const target = offer.scope === 'ALL' ? anyCourse : (covered[0]?.slug ?? null);
    const months = offer.durationDays ? offer.durationDays / 30 : 0;

    return {
      id: offer._id,
      title: offer.title,
      scope: offer.scope,
      price: f.money(offer.priceMinor, store.currency),
      period: offer.durationDays ? `/ ${m.common.period(offer.durationDays)}` : m.common.once,
      perMonth: months >= 2 ? m.common.perMonth(f.money(Math.round(offer.priceMinor / months / 100) * 100, store.currency)) : null,
      access: m.common.accessFor(offer.durationDays),
      courses: covered,
      best: offer === best,
      sale: onSale(offer)
        ? {
            was: f.money(offer.listPriceMinor, store.currency),
            save: m.sale.save(m.common.percent(Math.round((1 - offer.priceMinor / offer.listPriceMinor) * 100))),
            endsAt: offer.saleEndsAt!,
          }
        : null,
      checkout: selling && target ? checkoutHref(target, offer._id) : null,
    };
  });

  return { m, plans, selling, hasOffers: store.offers.length > 0 };
}

export type PlansViewProps = Awaited<ReturnType<typeof loadPlansView>>;
export type PlanRow = PlansViewProps['plans'][number];
