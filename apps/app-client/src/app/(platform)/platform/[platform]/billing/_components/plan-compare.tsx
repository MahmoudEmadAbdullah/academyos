"use client";

import { Fragment, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconCheck, IconChevronDown, IconX } from "@easy-edu/icons";
import { cn } from "cn";

import { type BillingPlan, type Entitlement, UNLIMITED, pick, planLabel } from "@/hooks/billing/billing.types";

export function PlanCompare({ plans }: { plans: BillingPlan[] }) {
  const t = useTranslations("billing");
  const locale = useLocale();
  const format = useFormatter();
  const [open, setOpen] = useState(false);

  const paid = plans.filter((plan) => plan.prices);
  const rows = paid[0]?.entitlements ?? [];
  if (!rows.length) return null;

  const groups = [...new Set(rows.map((row) => row.group))];

  const cell = (row: Entitlement | undefined) => {
    const openValue = row?.kind === "FEATURE" ? row.enabled : Boolean(row?.limit);
    if (!row || !openValue) {
      return <IconX className="mx-auto size-4 text-muted-foreground/60" aria-label={t("compare.excluded")} />;
    }
    if (row.kind === "FEATURE") return <IconCheck className="mx-auto size-4 text-primary" aria-label={t("compare.included")} />;
    if (row.limit === UNLIMITED) return t("unlimited");
    return row.unit === "mb"
      ? `${format.number((row.limit ?? 0) / 1024, { maximumFractionDigits: 1 })} GB`
      : format.number(row.limit ?? 0);
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="mx-auto flex items-center gap-2 rounded-full border bg-card px-5 py-2.5 text-sm font-semibold transition-colors hover:border-primary/40"
      >
        <IconChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
        {t(open ? "compare.hide" : "compare.show")}
      </button>

      {open && (
        <div className="overflow-x-auto rounded-3xl border bg-card">
          <table className="w-full min-w-[36rem] text-sm">
            <thead>
              <tr className="border-b">
                <th className="px-5 py-4 text-start font-semibold">{t("compare.feature")}</th>
                {paid.map((plan) => (
                  <th key={plan.key} className="w-32 px-3 py-4 text-center font-semibold">
                    {planLabel(plan.name)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <Fragment key={group}>
                  <tr className="border-b bg-muted/40">
                    <th colSpan={paid.length + 1} className="px-5 py-2 text-start text-xs font-semibold text-muted-foreground">
                      {pick(rows.find((row) => row.group === group)?.groupLabel, locale) || group}
                    </th>
                  </tr>
                  {rows
                    .filter((row) => row.group === group)
                    .map((row) => (
                      <tr key={row.key} className="border-b last:border-b-0">
                        <td className="px-5 py-3.5">{pick(row.label, locale)}</td>
                        {paid.map((plan) => (
                          <td key={plan.key} className="px-3 py-3.5 text-center font-medium tabular-nums">
                            {cell(plan.entitlements.find((entry) => entry.key === row.key))}
                          </td>
                        ))}
                      </tr>
                    ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
