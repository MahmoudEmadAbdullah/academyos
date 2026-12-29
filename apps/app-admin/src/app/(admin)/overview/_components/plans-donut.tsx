"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconChartDonut3, IconSchool, IconStack2 } from "@easy-edu/icons";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { IconBadge } from "@/components/custom/icon-badge";

import type { OverviewPlan } from "../_hooks/use-admin-overview";
import { PLAN_COLORS, PLAN_FALLBACK_COLOR } from "./metrics";

export function PlansDonut({ plans }: { plans: OverviewPlan[] }) {
  const t = useTranslations("overview");
  const format = useFormatter();
  const locale = useLocale();

  const total = plans.reduce((sum, plan) => sum + plan.count, 0);
  const name = (plan: OverviewPlan) => {
    const [first, second] = locale.startsWith("ar") ? [plan.name.ar, plan.name.en] : [plan.name.en, plan.name.ar];
    return first && second && first !== second ? `${first} - ${second}` : first || second || plan.key;
  };
  const color = (plan: OverviewPlan) => PLAN_COLORS[plan.key] ?? PLAN_FALLBACK_COLOR;
  const share = (count: number) =>
    format.number(total ? count / total : 0, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <section className="flex h-full flex-col rounded-2xl border bg-card">
      <h2 className="flex items-center gap-2.5 border-b px-5 py-4 text-base font-semibold">
        <IconStack2 className="size-5 shrink-0 text-primary" aria-hidden="true" />
        {t("plans.title")}
      </h2>

      {total === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-14 text-center">
          <IconBadge icon={IconChartDonut3} size="lg" />
          <p className="font-medium">{t("plans.emptyTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t("plans.empty")}</p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col p-5">
          <div className="relative mx-auto my-4 size-60" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart accessibilityLayer={false}>
                <Tooltip
                  content={({ active, payload }) => {
                    const plan = active ? (payload?.[0]?.payload as OverviewPlan | undefined) : undefined;
                    if (!plan) return null;
                    return (
                      <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-popover-foreground shadow-md" dir="auto">
                        <p className="text-sm font-semibold tabular-nums leading-tight">
                          {format.number(plan.count)} · {share(plan.count)}
                        </p>
                        <p className="text-[11px] leading-tight text-muted-foreground">{name(plan)}</p>
                      </div>
                    );
                  }}
                />
                <Pie
                  data={plans}
                  dataKey="count"
                  nameKey="key"
                  innerRadius="70%"
                  outerRadius="100%"
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={plans.length > 1 ? 4 : 0}
                  cornerRadius={plans.length > 1 ? 8 : 0}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {plans.map((plan) => (
                    <Cell key={plan.key} fill={color(plan)} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
              <p className="text-3xl font-bold tabular-nums leading-none">{format.number(total)}</p>
              <p className="mt-2 text-xs text-muted-foreground">{t("plans.total")}</p>
            </div>
          </div>

          <ul className="mt-auto space-y-4 pt-4">
            {plans.map((plan) => (
              <li key={plan.key} className="flex items-center gap-3 text-sm">
                <span className="size-3 shrink-0 rounded-full" style={{ background: color(plan) }} aria-hidden="true" />
                <span className="min-w-0 flex-1 font-medium">{name(plan)}</span>
                <span className="inline-flex items-center gap-1.5 tabular-nums text-muted-foreground">
                  <IconSchool className="size-4" aria-hidden="true" />
                  {format.number(plan.count)}
                </span>
                <span className="w-14 text-end font-bold tabular-nums">{share(plan.count)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
