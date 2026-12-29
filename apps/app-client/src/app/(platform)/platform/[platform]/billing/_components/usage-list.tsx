"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconCheck, IconLock } from "@easy-edu/icons";
import { cn } from "cn";

import { type Entitlement, UNLIMITED, pick } from "@/hooks/billing/billing.types";

export function UsageList({
  entitlements,
  onBuy,
}: {
  entitlements: Entitlement[];
  onBuy?: (row: Entitlement) => void;
}) {
  const t = useTranslations("billing");
  const locale = useLocale();
  const format = useFormatter();

  const groups = [...new Set(entitlements.map((row) => row.group))];

  const amount = (value: number, unit: string | null) =>
    unit === "mb"
      ? value >= 1024
        ? `${format.number(value / 1024, { maximumFractionDigits: 1 })} GB`
        : `${format.number(value)} MB`
      : format.number(value);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {groups.map((group) => (
        <div key={group} className="rounded-2xl border bg-card p-4">
          <h3 className="text-sm font-semibold text-muted-foreground">
            {pick(entitlements.find((row) => row.group === group)?.groupLabel, locale) || group}
          </h3>
          <ul className="mt-3 space-y-3">
            {entitlements
              .filter((row) => row.group === group)
              .map((row) => {
                if (row.kind === "FEATURE") {
                  return (
                    <li key={row.key} className="flex items-center gap-2.5 text-sm">
                      {row.enabled ? (
                        <IconCheck className="size-4 shrink-0 text-success" aria-hidden="true" />
                      ) : (
                        <IconLock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      )}
                      <span className={cn(!row.enabled && "text-muted-foreground")}>{pick(row.label, locale)}</span>
                      {!row.enabled && <span className="ms-auto text-xs text-muted-foreground">{t("notIncluded")}</span>}
                    </li>
                  );
                }

                const limit = row.limit ?? 0;
                const unlimited = limit === UNLIMITED;
                const used = row.used ?? 0;
                const percent = unlimited || limit === 0 ? 0 : Math.min(100, Math.round((used / limit) * 100));
                const full = !unlimited && limit > 0 && used >= limit;

                return (
                  <li key={row.key} className="space-y-1.5 text-sm">
                    <div className="flex items-center gap-2">
                      {limit === 0 && <IconLock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                      <span className={cn(limit === 0 && "text-muted-foreground")}>{pick(row.label, locale)}</span>
                      <span className={cn("ms-auto text-xs tabular-nums", full ? "font-medium text-destructive" : "text-muted-foreground")}>
                        {limit === 0
                          ? t("notIncluded")
                          : unlimited
                            ? row.used === null
                              ? t("unlimited")
                              : t("usedUnlimited", { used: amount(used, row.unit) })
                            : row.used === null
                              ? amount(limit, row.unit)
                              : t("usedOf", { used: amount(used, row.unit), limit: amount(limit, row.unit) })}
                      </span>
                    </div>
                    {row.kind === "QUOTA" && limit > 0 && !unlimited && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {(row.extra ?? 0) > 0 && (
                          <span className="font-medium text-success tabular-nums">{t("packs.extra", { extra: amount(row.extra ?? 0, row.unit) })}</span>
                        )}
                        {onBuy && (
                          <button type="button" onClick={() => onBuy(row)} className="ms-auto font-medium text-primary hover:underline">
                            {t("packs.more")}
                          </button>
                        )}
                      </div>
                    )}
                    {!unlimited && limit > 0 && row.used !== null && (
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="presentation">
                        <div
                          className={cn("h-full rounded-full transition-[width]", full ? "bg-destructive" : percent >= 80 ? "bg-warning" : "bg-primary")}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </div>
  );
}
