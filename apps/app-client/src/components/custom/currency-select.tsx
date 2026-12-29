"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Label } from "@academyos/frontend-shared/components/ui/label";
import {
  useCurrencies,
  useCurrencyByCountry,
} from "@/hooks/metadata/use-currencies";

export function CurrencySelect({
  id = "currency",
  value,
  onChange,
  country,
  disabled,
  className,
}: {
  id?: string;
  value: string;
  onChange: (currency: string) => void;
  country?: string;
  disabled?: boolean;
  className?: string;
}) {
  const t = useTranslations("platforms");
  const currencies = useCurrencies();
  const suggestion = useCurrencyByCountry(country);

  const suggestedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!country || country === suggestedFor.current) return;
    const suggested = suggestion.data?._id;
    if (!suggested) return;

    suggestedFor.current = country;
    if (!value) onChange(suggested);
  }, [country, suggestion.data, value, onChange]);

  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id}>{t("currencyLabel")}</Label>
      <select
        id={id}
        value={value}
        disabled={disabled || currencies.isPending}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
      >
        <option value="">{t("currencyNone")}</option>
        {currencies.data?.map((currency) => (
          <option key={currency._id} value={currency._id}>
            {currency.title} ({currency.currencyCode})
          </option>
        ))}
      </select>
      <p className="text-xs text-muted-foreground">{t("currencyHint")}</p>
    </div>
  );
}
