export interface Priced {
  priceMinor: number;
  listPriceMinor: number;
  saleEndsAt: string | null;
}

export function livePrice<T extends Priced>(item: T, now: number = Date.now()): T {
  if (!item.saleEndsAt) return item;
  const ends = Date.parse(item.saleEndsAt);
  if (Number.isFinite(ends) && ends > now && item.priceMinor < item.listPriceMinor) return item;
  return { ...item, priceMinor: item.listPriceMinor, saleEndsAt: null };
}

export const onSale = (item: Priced): boolean => Boolean(item.saleEndsAt) && item.priceMinor < item.listPriceMinor;

export function cardPrice(price: { amountMinor: number; listAmountMinor?: number; earlyEndsAt?: string | null }): {
  amountMinor: number;
  wasMinor: number | null;
} {
  const list = price.listAmountMinor;
  const ends = price.earlyEndsAt ? Date.parse(price.earlyEndsAt) : NaN;
  const running = typeof list === 'number' && list > price.amountMinor && Number.isFinite(ends) && ends > Date.now();
  return running ? { amountMinor: price.amountMinor, wasMinor: list } : { amountMinor: list ?? price.amountMinor, wasMinor: null };
}
