import { OfferDocument } from 'src/domains/commerce/offers/schemas/offer.schema';
import { offerPrice } from 'src/domains/commerce/offers/utils/offer-price.util';
import { ApiOffer } from './offer.model';

type Populated = { _id: unknown; title?: string; slug?: string } | null;

export function toApiOffer(offer: OfferDocument): ApiOffer {
  const course = offer.course as unknown as Populated;
  const price = offerPrice(offer);
  const courses = (offer.courses ?? []) as unknown as Populated[];

  return {
    _id: String(offer._id),
    scid: offer.scid,
    title: offer.title,
    scope: offer.scope,
    course: course?.title ? { _id: String(course._id), title: course.title, slug: course.slug ?? '' } : null,
    courses: courses
      .filter((item): item is NonNullable<Populated> => Boolean(item?.title))
      .map((item) => ({ _id: String(item._id), title: item.title!, slug: item.slug ?? '' })),
    priceMinor: offer.priceMinor,
    earlyPriceMinor: offer.earlyPriceMinor ?? null,
    earlyEndsAt: offer.earlyEndsAt ?? null,
    currentPriceMinor: price.priceMinor,
    currentEndsAt: price.earlyEndsAt,
    durationDays: offer.durationDays ?? null,
    active: offer.active,
    position: offer.position,
  };
}
