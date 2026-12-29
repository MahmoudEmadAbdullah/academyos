"use client";

import { useState } from "react";

import { startHref } from "@/config/links";
import { IconBuildingSkyscraper, IconPlant2, IconSeedling, IconSparkles } from "@easy-edu/icons";
import { cn } from "cn";

import { Check } from "@/components/ui/icons";
import { type Plan, pick, planLabel } from "@/lib/site-api";
import { SIDES } from "@/lib/reveal";
import type { EnumValue, SubscriptionPeriod } from "@academyos/enums";

export type Period = EnumValue<typeof SubscriptionPeriod>;
const PERIODS: Period[] = ["monthly", "quarterly", "yearly"];
const MONTHS: Record<Period, number> = { monthly: 1, quarterly: 3, yearly: 12 };

const ICONS: Record<string, typeof IconSeedling> = { nawa: IconSeedling, kayan: IconPlant2, sarh: IconBuildingSkyscraper };

export type PlanCardLabels = {
  periodAria: string;
  period: Record<Period, string>;
  per: Record<Period, string>;
  save: string;
  perMonth: string;
  currency: string;
  star: string;
  cta: string;
};

export function PlanCards({
  plans,
  locale,
  startCta,
  labels,
}: {
  plans: Plan[];
  locale: string;
  startCta: string;
  labels: PlanCardLabels;
}) {
  const [period, setPeriod] = useState<Period>("monthly");

  const number = (minor: number) => Math.round(minor / 100).toLocaleString("en-US");
  const savingOf = (plan: Plan, option: Period) =>
    Math.round((1 - plan.prices[option] / (plan.prices.monthly * MONTHS[option])) * 100);

  return (
    <>
      <div className="bill rv" role="group" aria-label={labels.periodAria}>
        {PERIODS.map((option) => {
          const saving = Math.max(0, ...plans.map((plan) => savingOf(plan, option)));
          return (
            <button
              type="button"
              key={option}
              className={cn(period === option && "on")}
              aria-pressed={period === option}
              onClick={() => setPeriod(option)}
            >
              {labels.period[option]}
              {saving > 0 && <span className="bill-save">{labels.save.replace("{percent}", String(saving))}</span>}
            </button>
          );
        })}
      </div>

      <div className="plans">
        {plans.map((plan, index) => {
          const Icon = ICONS[plan.key] ?? IconSparkles;
          const price = plan.prices[period];
          const saving = savingOf(plan, period);

          return (
            <article className={cn("plan rv", SIDES[index % SIDES.length], plan.recommended && "pick")} key={plan.key}>
              {plan.recommended && <span className="star">{labels.star}</span>}
              <h3>
                <Icon className="i plan-ic" aria-hidden="true" />
                {planLabel(plan.name)}
              </h3>
              <p className="for">{pick(plan.description, locale)}</p>

              {saving > 0 && (
                <p className="was">
                  <s className="num">{number(plan.prices.monthly * MONTHS[period])}</s>
                  <span className="bill-save">{labels.save.replace("{percent}", String(saving))}</span>
                </p>
              )}
              <p className="price" aria-live="polite">
                <span className="num">{number(price)}</span>
                <small>
                  <b>{labels.currency}</b> / {labels.per[period]}
                </small>
              </p>
              {period !== "monthly" && (
                <p className="per-month">
                  {labels.perMonth.replace("{amount}", `${number(price / MONTHS[period])} ${labels.currency}`)}
                </p>
              )}

              <a className={cn("btn", plan.recommended ? "btn-c" : "btn-p")} href={startHref(`${startCta}-${plan.key}`)}>
                {labels.cta}
              </a>

              <ul>
                {plan.features.map((feature) => (
                  <li key={feature.en || feature.ar}>
                    <Check />
                    <span>{pick(feature, locale)}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </>
  );
}
