import { intlTag } from './config';

export interface Format {
  number: (value: number, digits?: number) => string;
  date: (iso: string | Date) => string;
  dateTime: (iso: string | Date) => string;
  money: (amountMinor: number, currency: string | null | undefined) => string;
}

const cache = new Map<string, Format>();

export function formatFor(locale: string): Format {
  const hit = cache.get(locale);
  if (hit) return hit;

  const tag = intlTag(locale);
  const integer = new Intl.NumberFormat(tag);
  const dateFormat = new Intl.DateTimeFormat(tag, { year: 'numeric', month: 'long', day: 'numeric' });
  const dateTimeFormat = new Intl.DateTimeFormat(tag, { dateStyle: 'medium', timeStyle: 'short' });
  const currencies = new Map<string, Intl.NumberFormat>();

  const format: Format = {
    number: (value, digits) =>
      digits === undefined ? integer.format(value) : new Intl.NumberFormat(tag, { maximumFractionDigits: digits }).format(value),
    date: (iso) => dateFormat.format(new Date(iso)),
    dateTime: (iso) => dateTimeFormat.format(new Date(iso)),
    money: (amountMinor, currency) => {
      const amount = amountMinor / 100;
      const digits = Number.isInteger(amount) ? 0 : 2;
      if (!currency) return new Intl.NumberFormat(tag, { minimumFractionDigits: digits }).format(amount);
      const key = `${currency}:${digits}`;
      let money = currencies.get(key);
      if (!money) {
        money = new Intl.NumberFormat(tag, { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits });
        currencies.set(key, money);
      }
      return money.format(amount);
    },
  };
  cache.set(locale, format);
  return format;
}
