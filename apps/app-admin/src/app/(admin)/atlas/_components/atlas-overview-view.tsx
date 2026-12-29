"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconAlertTriangle, IconCoin, IconCpu, IconMessage, IconMessages, IconSchool, IconSparkles } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { type DateRange, DateRangeFilter, lastDays } from "@/components/custom/date-range-filter";
import { IconBadge } from "@/components/custom/icon-badge";
import { TeamToggle } from "@/components/custom/team-toggle";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { KpiCard } from "../../overview/_components/kpi-card";
import { useAtlasFormat } from "../_hooks/use-atlas-format";
import { useAtlasOverview } from "../_hooks/use-atlas";
import { TokenUsageChart } from "./token-usage-chart";

export function AtlasOverviewView() {
  const t = useTranslations("atlas");
  const f = useAtlasFormat();
  const [range, setRange] = useState<DateRange>(() => lastDays(30));
  const [includeInternal, setIncludeInternal] = useState(false);
  const overview = useAtlasOverview(range, includeInternal);
  const data = overview.data;

  const costSeries = data?.pricing
    ? data.promptTokens.series.map((prompt, index) => (prompt * data.pricing!.inputPerM + (data.completionTokens.series[index] ?? 0) * data.pricing!.outputPerM) / 1_000_000)
    : [];
  const perConversation = data && data.conversations.total ? data.messages.total / data.conversations.total : 0;
  const modelsTotal = data?.models.reduce((total, model) => total + model.tokens, 0) ?? 0;

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border bg-gradient-to-b from-secondary/60 to-card p-6">
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">{t("overview.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("overview.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <DateRangeFilter value={range} onChange={setRange} clearable={false} />
          <TeamToggle checked={includeInternal} onChange={setIncludeInternal} team={data} />
        </div>
      </section>

      {overview.isPending ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-44 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-96 rounded-2xl" />
        </>
      ) : overview.isError || !data ? (
        <section className="rounded-2xl border bg-card">
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconBadge icon={IconAlertTriangle} size="lg" />
            <p className="font-medium">{t("errorTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{overview.error?.message ?? t("error")}</p>
            <Button variant="outline" size="sm" onClick={() => overview.refetch()}>
              {t("retry")}
            </Button>
          </div>
        </section>
      ) : (
        <div className={cn("space-y-6 transition-opacity", overview.isPlaceholderData && "opacity-60")}>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label={t("stat.tokens")}
              value={f.compact(data.tokens.total)}
              total={data.tokens.total}
              previous={data.tokens.previous}
              series={data.tokens.series}
              icon={IconSparkles}
            />
            <KpiCard
              label={t("stat.cost")}
              value={f.cost(data.costUsd)}
              total={data.costUsd ?? 0}
              previous={data.costUsd != null && data.previousCostUsd != null ? data.previousCostUsd : undefined}
              series={costSeries}
              icon={IconCoin}
              hint={data.pricing ? t("stat.costHint", { input: f.cost(data.pricing.inputPerM), output: f.cost(data.pricing.outputPerM) }) : t("stat.costMissing")}
            />
            <KpiCard
              label={t("stat.conversations")}
              value={f.number(data.conversations.total)}
              total={data.conversations.total}
              previous={data.conversations.previous}
              series={data.conversations.series}
              icon={IconMessages}
            />
            <KpiCard
              label={t("stat.messages")}
              value={f.number(data.messages.total)}
              total={data.messages.total}
              previous={data.messages.previous}
              series={data.messages.series}
              icon={IconMessage}
            />
          </section>

          <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
            <span>{t("overview.split", { input: f.number(data.promptTokens.total), output: f.number(data.completionTokens.total) })}</span>
            <span>{t("overview.active", { platforms: data.activePlatforms, users: data.activeUsers })}</span>
            <span>{t("overview.perConversation", { count: f.number(Math.round(perConversation * 10) / 10) })}</span>
          </p>

          <div className="grid gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <TokenUsageChart days={data.days} prompt={data.promptTokens.series} completion={data.completionTokens.series} />
            </div>

            <section className="rounded-2xl border bg-card">
              <h2 className="flex items-center gap-2.5 border-b px-5 py-4 text-base font-semibold">
                <IconCpu className="size-5 shrink-0 text-primary" aria-hidden="true" />
                {t("models.title")}
              </h2>
              {data.models.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-muted-foreground">{t("models.empty")}</p>
              ) : (
                <ul className="space-y-5 p-5">
                  {data.models.map((model) => {
                    const share = modelsTotal ? model.tokens / modelsTotal : 0;
                    return (
                      <li key={model.model} className="space-y-2">
                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                          <span className="font-mono font-medium" dir="ltr">
                            {model.model}
                          </span>
                          <span className="flex items-center gap-2 text-xs tabular-nums text-muted-foreground">
                            <span>{f.compact(model.tokens)}</span>
                            <span dir="ltr">{f.cost(model.costUsd)}</span>
                            <span dir="ltr">{f.number(Math.round(share * 1000) / 10)}%</span>
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-muted" role="presentation">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, share * 100)}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <section className="overflow-hidden rounded-2xl border bg-card">
            <h2 className="flex items-center gap-2.5 border-b px-5 py-4 text-base font-semibold">
              <IconSchool className="size-5 shrink-0 text-primary" aria-hidden="true" />
              {t("top.title")}
            </h2>
            {data.topPlatforms.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-14 text-center">
                <IconBadge icon={IconSparkles} size="lg" />
                <p className="font-medium">{t("top.emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("top.emptyHint")}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-5 py-2.5 text-start font-medium">{t("top.platform")}</th>
                      <th className="px-5 py-2.5 text-start font-medium">{t("top.conversations")}</th>
                      <th className="px-5 py-2.5 text-start font-medium">{t("top.messages")}</th>
                      <th className="px-5 py-2.5 text-start font-medium">{t("top.tokens")}</th>
                      <th className="px-5 py-2.5 text-start font-medium">{t("top.cost")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.topPlatforms.map((row, index) => (
                      <tr key={row.platform?._id ?? `deleted-${index}`}>
                        <td className="px-5 py-3">
                          {row.platform ? (
                            <Link href={`/platforms/${row.platform._id}`} className="group block rounded outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                              <span className="block font-medium group-hover:text-primary">{row.platform.name}</span>
                              <span className="block text-xs text-muted-foreground">
                                <LtrText>{row.platform.subdomain}</LtrText>
                              </span>
                            </Link>
                          ) : (
                            <span className="text-muted-foreground">{t("deletedPlatform")}</span>
                          )}
                        </td>
                        <td className="px-5 py-3 tabular-nums">{f.number(row.conversations)}</td>
                        <td className="px-5 py-3 tabular-nums">{f.number(row.messages)}</td>
                        <td className="px-5 py-3 tabular-nums">{f.number(row.tokens)}</td>
                        <td className="px-5 py-3 tabular-nums">{f.cost(row.costUsd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
