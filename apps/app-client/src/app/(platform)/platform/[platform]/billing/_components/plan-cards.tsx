"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconBuildingSkyscraper, IconCheck, IconPlant2, IconSeedling, IconSparkles } from "@easy-edu/icons";
import { cn } from "cn";

import { IconBadge } from "@/components/custom/icon-badge";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  BILLING_PERIODS,
  type BillingPeriod,
  type BillingPlan,
  pick,
  planLabel,
} from "@/hooks/billing/billing.types";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

const MONTHS: Record<BillingPeriod, number> = { MONTHLY: 1, QUARTERLY: 3, YEARLY: 12 };

const PLAN_ICONS: Record<string, typeof IconSeedling> = {
  nawa: IconSeedling,
  kayan: IconPlant2,
  sarh: IconBuildingSkyscraper,
};

export function PlanCards({
  plans,
  currency,
  currentKey,
  currentPeriod,
  canPay,
  onChoose,
}: {
  plans: BillingPlan[];
  currency: string;
  currentKey: string | null;
  currentPeriod: BillingPeriod | null;
  canPay: boolean;
  onChoose: (plan: string, period: BillingPeriod) => void;
}) {
  const t = useTranslations("billing");
  const locale = useLocale();
  const money = useMoneyFormat();
  const [period, setPeriod] = useState<BillingPeriod>(currentPeriod ?? "MONTHLY");

  const savingOf = (option: BillingPeriod) =>
    Math.max(
      0,
      ...plans.map((plan) =>
        plan.prices
          ? Math.round((1 - plan.prices[option.toLowerCase() as Lowercase<BillingPeriod>] / (plan.prices.monthly * MONTHS[option])) * 100)
          : 0,
      ),
    );

  return (
    <div className="space-y-6">
      <div
        className="mx-auto flex w-fit max-w-full flex-wrap justify-center gap-1 rounded-3xl border bg-card p-1.5 shadow-sm sm:rounded-full"
        role="tablist"
        aria-label={t("periodLabel")}
      >
        {BILLING_PERIODS.map((option) => {
          const saving = savingOf(option);
          return (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={period === option}
              onClick={() => setPeriod(option)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition-colors sm:gap-2 sm:px-5",
                period === option ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`period.${option}`)}
              {saving > 0 && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs",
                    period === option ? "bg-white/20" : "bg-success/10 text-success",
                  )}
                >
                  {t("saveBadge", { percent: saving })}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        {plans.map((plan) => {
          if (!plan.prices) return null;
          const price = plan.prices[period.toLowerCase() as Lowercase<BillingPeriod>];
          const perMonth = Math.round(price / MONTHS[period] / 100) * 100;
          const saving = Math.round((1 - price / (plan.prices.monthly * MONTHS[period])) * 100);
          const isCurrent = plan.key === currentKey && period === currentPeriod;
          const [, amount, unit] = /^([\d.,٠-٩٬٫\s]*\d)\s+(\D+)$/.exec(money(price, currency)) ?? [null, money(price, currency), ""];
          const Icon = PLAN_ICONS[plan.key] ?? IconSparkles;
          const rows = plan.features.map((line) => pick(line, locale)).filter(Boolean);

          return (
            <article
              key={plan.key}
              className={cn(
                "relative flex flex-col rounded-3xl border bg-card p-6",
                plan.recommended && "border-primary shadow-xl shadow-primary/10 lg:-mt-3 lg:pt-9",
              )}
            >
              {plan.recommended && (
                <Badge className="absolute -top-px start-1/2 -translate-x-1/2 rounded-t-none rounded-b-xl bg-[var(--coral-500)] px-4 py-1 text-[var(--blue-950)] rtl:translate-x-1/2">
                  {t("recommended")}
                </Badge>
              )}
              <div className="flex items-center gap-3">
                <IconBadge icon={Icon} size="md" />
                <h3 className="text-xl font-bold">{planLabel(plan.name)}</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground lg:min-h-[2.9rem]">{pick(plan.description, locale)}</p>

              {saving > 0 && (
                <p className="mt-3 flex items-center gap-2 text-sm">
                  <s className="text-muted-foreground tabular-nums">{money(plan.prices.monthly * MONTHS[period], currency)}</s>
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                    {t("saveBadge", { percent: saving })}
                  </span>
                </p>
              )}
              <p className={cn("flex items-baseline gap-1.5 leading-normal", saving > 0 ? "mt-0" : "mt-2")}>
                <span className="text-4xl leading-[1.35] font-bold tracking-tight tabular-nums">{amount}</span>
                {unit && <span className="text-xl font-semibold text-primary">{unit}</span>}
                <span className="text-sm font-medium text-primary">/ {t(`per.${period}`)}</span>
              </p>
              {period !== "MONTHLY" && (
                <p className="text-xs text-muted-foreground">{t("perMonth", { amount: money(perMonth, currency) })}</p>
              )}

              <Button
                className={cn(
                  "mt-4 h-11 w-full text-base",
                  plan.recommended && "bg-[var(--coral-500)] text-[var(--blue-950)] hover:bg-[var(--coral-500)]/90",
                )}
                variant="default"
                disabled={!canPay || isCurrent}
                onClick={() => onChoose(plan.key, period)}
              >
                {isCurrent ? t("currentPlan") : plan.key === currentKey ? t("changePeriod") : t("choose")}
              </Button>

              <ul className="mt-6 space-y-2.5 border-t pt-5 text-sm">
                {rows.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <IconCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    {line}
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </div>
  );
}
