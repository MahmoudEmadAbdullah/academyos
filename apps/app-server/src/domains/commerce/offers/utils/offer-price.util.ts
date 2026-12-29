export interface PricedOffer {
  priceMinor: number;
  earlyPriceMinor?: number | null;
  earlyEndsAt?: Date | null;
}

export interface OfferPrice {
  priceMinor: number;
  listPriceMinor: number;
  earlyEndsAt: Date | null;
}

export function offerPrice(offer: PricedOffer, now: Date = new Date()): OfferPrice {
  const early = offer.earlyPriceMinor;
  const ends = offer.earlyEndsAt ? new Date(offer.earlyEndsAt) : null;
  const running =
    typeof early === 'number' &&
    Number.isInteger(early) &&
    early >= 1 &&
    early < offer.priceMinor &&
    ends !== null &&
    ends.getTime() > now.getTime();

  return running
    ? { priceMinor: early, listPriceMinor: offer.priceMinor, earlyEndsAt: ends }
    : { priceMinor: offer.priceMinor, listPriceMinor: offer.priceMinor, earlyEndsAt: null };
}
