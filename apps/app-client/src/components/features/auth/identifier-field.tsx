"use client";

import { useEffect } from "react";
import { IconMail as Mail, IconPhone as Phone } from "@easy-edu/icons";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Input } from "@academyos/frontend-shared/components/ui/input";
import { FieldError } from "@academyos/frontend-shared/components/ui/field";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useCountries } from "@/hooks/metadata/use-countries";
import { withPhoneKey } from "@academyos/frontend-shared/lib/utils/format";
import type { IdentifierType } from "@/lib/types/auth";

type Props = {
  type: IdentifierType;
  onTypeChange: (type: IdentifierType) => void;
  value: string;
  onValueChange: (value: string) => void;
  country?: string;
  onCountryChange: (country: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  lockType?: boolean;
};

export function IdentifierField({
  type,
  onTypeChange,
  value,
  onValueChange,
  country,
  onCountryChange,
  disabled,
  invalid,
  autoFocus,
  lockType = false,
}: Props) {
  const t = useTranslations("auth");
  const { data: countries, isPending, isError } = useCountries();
  const selected = countries?.find((item) => item._id === country);

  useEffect(() => {
    if (type !== "PHONE" || country || !countries?.length) return;
    onCountryChange(countries[0]._id);
  }, [countries, country, type, onCountryChange]);

  return (
    <div className="space-y-2">
      {!lockType && (
        <div className="flex rounded-lg bg-muted p-0.5" role="tablist">
          {(["PHONE", "EMAIL"] as const).map((option) => {
            const Icon = option === "PHONE" ? Phone : Mail;
            const active = type === option;
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={disabled}
                onClick={() => onTypeChange(option)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-[7px] px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" />
                {option === "PHONE" ? t("phone") : t("email")}
              </button>
            );
          })}
        </div>
      )}

      {type === "PHONE" ? (
        <div
          className={cn(
            "flex h-11 items-stretch overflow-hidden rounded-lg border border-input bg-background transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
            invalid && "border-destructive ring-destructive/20",
          )}
        >
          <div className="relative flex items-center gap-1 border-e border-input bg-muted/40 ps-2 pe-1 text-sm">
            {isPending ? (
              <Spinner className="size-3.5 text-muted-foreground" />
            ) : (
              <span dir="ltr" className="tabular-nums text-muted-foreground">
                {withPhoneKey(selected?.phonekey) || "—"}
              </span>
            )}
            <select
              aria-label={t("country")}
              disabled={disabled || isPending || isError}
              value={country ?? ""}
              onChange={(event) => onCountryChange(event.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              <option value="" disabled>
                {t("country")}
              </option>
              {countries?.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name} ({withPhoneKey(item.phonekey)})
                </option>
              ))}
            </select>
          </div>

          <Input
            dir="ltr"
            inputMode="tel"
            autoComplete="tel"
            autoFocus={autoFocus}
            disabled={disabled}
            aria-invalid={invalid}
            placeholder={t("identifierPlaceholder")}
            value={value}
            onChange={(event) => onValueChange(event.target.value)}
            className="h-full flex-1 rounded-none border-0 bg-transparent px-3 text-start focus-visible:ring-0"
          />
        </div>
      ) : (
        <Input
          dir="ltr"
          type="email"
          autoComplete="email"
          autoFocus={autoFocus}
          disabled={disabled}
          aria-invalid={invalid}
          placeholder={t("emailPlaceholder")}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          className="h-11 text-start"
        />
      )}

      {isError && type === "PHONE" && (
        <FieldError>{t("countriesError")}</FieldError>
      )}
    </div>
  );
}
