import Link from 'next/link';
import type { StoreOffer } from '@/lib/commerce';
import { getI18n } from '@/lib/i18n/current';
import { checkoutHref } from '@/lib/routes';
import { onSale } from '@/lib/live-price';
import { SaleCountdown } from '@/components/SaleCountdown';

const SCOPE_ORDER: Record<StoreOffer['scope'], number> = {
  COURSE: 0,
  BUNDLE: 1,
  ALL: 2,
};

const BUNDLE_PREVIEW = 3;

const perDay = (offer: StoreOffer): number => offer.priceMinor / (offer.durationDays ?? 5 * 365);

export async function OfferList({
  offers,
  currency,
  courseSlug,
  lessons,
  certificate,
}: {
  offers: StoreOffer[];
  currency: string | null;
  courseSlug: string;
  lessons: number;
  certificate: boolean;
}) {
  const { m, f } = await getI18n();
  const ordered = [...offers].sort((a, b) => SCOPE_ORDER[a.scope] - SCOPE_ORDER[b.scope]);
  const best = ordered.length > 1 ? ordered.reduce((min, offer) => (perDay(offer) < perDay(min) ? offer : min)) : null;
  const featured = best ?? ordered[0];

  return (
    <div className="sc-plans" data-count={Math.min(ordered.length, 3)}>
      {ordered.map((offer) => {
        const months = offer.durationDays ? offer.durationDays / 30 : 0;

        return (
          <article key={offer._id} className="sc-plan" data-featured={offer === featured || undefined} data-sale={onSale(offer) || undefined}>
            {onSale(offer) ? (
              <p className="sc-sale-badge">{m.sale.badge}</p>
            ) : offer === best ? (
              <p className="sc-plan__badge">{m.course.best}</p>
            ) : null}

            <header className="sc-plan__head">
              <h3 className="sc-plan__name">{offer.title}</h3>
              <p className="sc-plan__price">
                <strong>{f.money(offer.priceMinor, currency)}</strong>
                <span>{offer.durationDays ? `/ ${m.common.period(offer.durationDays)}` : m.common.once}</span>
              </p>
              {onSale(offer) ? (
                <>
                  <p className="sc-sale-was">
                    <s>{f.money(offer.listPriceMinor, currency)}</s>
                    <span>{m.sale.save(m.common.percent(Math.round((1 - offer.priceMinor / offer.listPriceMinor) * 100)))}</span>
                  </p>
                  <SaleCountdown endsAt={offer.saleEndsAt!} compact />
                </>
              ) : null}
              <p className="sc-plan__per">
                {months >= 2 ? m.common.perMonth(f.money(Math.round(offer.priceMinor / months / 100) * 100, currency)) : ' '}
              </p>
            </header>

            <ul className="sc-plan__features">
              <li>
                {offer.scope === 'ALL'
                  ? m.course.coversAll
                  : offer.scope === 'BUNDLE'
                    ? m.course.bundleCount(offer.courses.length)
                    : m.course.wholeCourse(lessons)}
                {offer.scope === 'BUNDLE' && offer.courses.length ? (
                  <span className="sc-plan__sub">
                    {offer.courses
                      .slice(0, BUNDLE_PREVIEW)
                      .map((course) => course.title)
                      .join(' · ')}
                    {offer.courses.length > BUNDLE_PREVIEW ? m.course.more(offer.courses.length - BUNDLE_PREVIEW) : ''}
                  </span>
                ) : null}
              </li>
              <li>{m.common.accessFor(offer.durationDays)}</li>
              {certificate ? <li>{m.course.certificate}</li> : null}
              <li>{m.course.oneTime}</li>
            </ul>

            <Link href={checkoutHref(courseSlug, offer._id)} className="sc-button sc-plan__cta">
              {m.course.subscribeTo(offer.title)}
            </Link>
          </article>
        );
      })}
    </div>
  );
}
