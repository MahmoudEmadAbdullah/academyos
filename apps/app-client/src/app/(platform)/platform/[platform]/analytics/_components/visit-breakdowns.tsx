"use client";

import {
  type TablerIcon,
  IconBrowser,
  IconBuildingSkyscraper,
  IconCpu,
  IconDevices,
  IconFlag,
  IconShare3,
} from "@easy-edu/icons";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import type { PlatformAnalytics } from "../_hooks/use-platform-analytics";

const CARDS: { dimension: string; icon: TablerIcon }[] = [
  { dimension: "source", icon: IconShare3 },
  { dimension: "country", icon: IconFlag },
  { dimension: "city", icon: IconBuildingSkyscraper },
  { dimension: "device", icon: IconDevices },
  { dimension: "browser", icon: IconBrowser },
  { dimension: "os", icon: IconCpu },
];

const SHOWN = 5;

export function VisitBreakdowns({ data }: { data: PlatformAnalytics }) {
  const t = useTranslations("analytics");
  const format = useFormatter();
  const locale = useLocale();

  const regions = new Intl.DisplayNames([locale], { type: "region" });

  const rowsOf = (dimension: string) =>
    dimension === "source"
      ? data.sources.map((row) => ({ key: row.source, count: row.count }))
      : (data.breakdowns.find((row) => row.dimension === dimension)?.rows ?? []);

  const nameOf = (dimension: string, key: string): string => {
    if (dimension === "source" && key === "direct") return t("sourceDirect");
    if (dimension === "device") return t.has(`breakdown.deviceName.${key}`) ? t(`breakdown.deviceName.${key}`) : key;
    if (key === "other" || key === "unknown") return t("breakdown.other");
    if (dimension === "country") {
      try {
        return regions.of(key) ?? key;
      } catch {
        return key;
      }
    }
    return key;
  };

  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold">{t("breakdown.title")}</h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {CARDS.map(({ dimension, icon: Icon }) => {
          const rows = rowsOf(dimension).slice(0, SHOWN);
          const top = rows[0]?.count ?? 0;
          const geographic = dimension === "country" || dimension === "city";

          return (
            <article key={dimension} className="rounded-2xl border bg-card p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Icon className="size-6 text-icon" aria-hidden="true" />
                {t(`breakdown.dimension.${dimension}`)}
              </h3>

              {rows.length ? (
                <ol className="mt-4 space-y-3">
                  {rows.map((row) => (
                    <li key={row.key}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="min-w-0 truncate" dir="auto">
                          {nameOf(dimension, row.key)}
                        </span>
                        <span className="font-semibold tabular-nums">{format.number(row.count)}</span>
                      </div>
                      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-primary"
                          style={{ width: `${top > 0 ? Math.max((row.count / top) * 100, 2) : 0}%` }}
                        />
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">
                  {geographic ? t("breakdown.emptyGeo") : t("breakdown.empty")}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
