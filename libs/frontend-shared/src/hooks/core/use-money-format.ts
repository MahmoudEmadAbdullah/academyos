"use client";

import { useMemo } from "react";
import { useFormatter, useLocale } from "next-intl";

const ARABIC_WORDS: Record<string, string> = { EGP: "جنيه" };

export function useMoneyFormat() {
  const format = useFormatter();
  const locale = useLocale();

  return useMemo(
    () => (minor: number, currency: string | null | undefined) => {
      const amount = minor / 100;
      const fraction = Number.isInteger(amount) ? 0 : 2;
      const word = locale.startsWith("ar") && currency ? ARABIC_WORDS[currency] : undefined;
      if (word) return `${format.number(amount, { minimumFractionDigits: fraction, maximumFractionDigits: 2 })} ${word}`;
      return currency
        ? format.number(amount, { style: "currency", currency, minimumFractionDigits: fraction, maximumFractionDigits: 2 })
        : format.number(amount, { minimumFractionDigits: fraction, maximumFractionDigits: 2 });
    },
    [format, locale],
  );
}

export function toMinor(major: string): number | null {
  const value = Number(major.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(",", "."));
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100);
}
