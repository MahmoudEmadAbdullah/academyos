"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertTriangle, IconChartBar, IconClipboardCheck, IconHourglass, IconSchool, IconUsers, type TablerIcon } from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { IconBadge } from "@/components/custom/icon-badge";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { useLearningOverview } from "../_hooks/use-learning-overview";
import type { AnalyticsPeriod } from "../_hooks/use-platform-analytics";

const pct = (value: number | null) => (value === null ? null : Math.round(value * 100));
const tone = (value: number | null) => (value === null ? "bg-muted" : value >= 0.75 ? "bg-success" : value >= 0.5 ? "bg-primary" : "bg-destructive");

export function LearningView({ period }: { period: AnalyticsPeriod }) {
  const t = useTranslations("analytics.learning");
  const format = useFormatter();
  const { subdomain } = usePlatform();
  const data = useLearningOverview(period);

  if (data.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (data.error || !data.data) return <p className="text-sm text-destructive">{data.error?.message ?? t("loadError")}</p>;
  const { totals, exams, tags, students } = data.data;

  if (!exams.length) {
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <IconBadge icon={IconClipboardCheck} size="lg" />
        <div className="space-y-1">
          <p className="font-medium">{t("emptyTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
        </div>
      </div>
    );
  }

  const tiles: { key: string; icon: TablerIcon; value: string; hint: string; warn?: boolean }[] = [
    { key: "average", icon: IconChartBar, value: pct(totals.average) === null ? "—" : `${pct(totals.average)}%`, hint: t("tile.averageHint", { count: totals.graded }) },
    { key: "count", icon: IconClipboardCheck, value: String(totals.exams + totals.homework), hint: t("tile.countHint", { exams: totals.exams, homework: totals.homework }) },
    { key: "pending", icon: IconHourglass, value: String(totals.pending), hint: t("tile.pendingHint"), warn: totals.pending > 0 },
    { key: "unreleased", icon: IconAlertTriangle, value: String(totals.readyUnreleased), hint: t("tile.unreleasedHint"), warn: totals.readyUnreleased > 0 },
  ];

  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.key} className="rounded-2xl border bg-card p-4 shadow-xs">
            <dt className="flex items-center gap-2 text-sm text-muted-foreground">
              <IconBadge icon={tile.icon} size="sm" tone={tile.warn ? "danger" : "brand"} />
              {t(`tile.${tile.key}`)}
            </dt>
            <dd className="mt-3 text-[1.7rem] leading-[1.4] font-semibold tracking-tight tabular-nums">{tile.value}</dd>
            <dd className="mt-1 truncate text-xs text-muted-foreground">{tile.hint}</dd>
          </div>
        ))}
      </dl>

      <section className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <header className="border-b px-5 py-4">
          <h2 className="text-base font-semibold">{t("examsTitle")}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{t("examsHint")}</p>
        </header>
        <ul className="divide-y">
          {exams.map((row) => {
            const value = pct(row.average);
            return (
              <li key={row.exam}>
                <Link
                  href={platformHref(subdomain, `${row.delivery === "PAPER" ? "/paper" : "/exams"}/${row.exam}?tab=results`)}
                  className="grid grid-cols-1 gap-x-4 gap-y-2 px-5 py-3 hover:bg-muted/30 sm:grid-cols-[minmax(0,1fr)_10rem_minmax(0,12rem)] sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-medium">{row.title}</p>
                    <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <Badge variant="muted">{row.kind === "HOMEWORK" ? t("homework") : row.delivery === "PAPER" ? t("paper") : t("exam")}</Badge>
                      {row.closesAt && <span>{format.dateTime(new Date(row.closesAt), { day: "numeric", month: "short" })}</span>}
                      <span>{t("gradedOf", { graded: row.graded, submitted: row.submitted })}</span>
                      {row.pending > 0 && <Badge variant="warning">{t("pendingBadge", { count: row.pending })}</Badge>}
                      {row.readyUnreleased && <Badge variant="destructive">{t("unreleasedBadge")}</Badge>}
                      {row.open && <Badge variant="success">{t("openBadge")}</Badge>}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold tabular-nums">{value === null ? "—" : `${value}%`}</p>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <span className={cn("block h-full rounded-full", tone(row.average))} style={{ width: `${value ?? 0}%` }} />
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {row.weakestTag ? t("weakest", { tag: row.weakestTag, percent: pct(row.weakestRate) ?? 0 }) : t("noTags")}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="space-y-3 rounded-2xl border bg-card p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <IconBadge icon={IconSchool} size="sm" />
            {t("tagsTitle")}
          </h2>
          <p className="text-xs text-muted-foreground">{t("tagsHint")}</p>
          {tags.length ? (
            <ul className="space-y-3">
              {tags.map((tag) => {
                const value = pct(tag.successRate);
                return (
                  <li key={tag.tag} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="truncate font-medium">{tag.tag}</span>
                      <span className="shrink-0 tabular-nums">
                        {value}%<span className="ms-1.5 text-xs text-muted-foreground">{t("answers", { count: tag.graded })}</span>
                      </span>
                    </div>
                    <span className="block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <span className={cn("block h-full rounded-full", tone(tag.successRate))} style={{ width: `${value ?? 0}%` }} />
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t("tagsEmpty")}</p>
          )}
        </section>

        <section className="space-y-3 rounded-2xl border bg-card p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <IconBadge icon={IconUsers} size="sm" />
            {t("studentsTitle")}
          </h2>
          <p className="text-xs text-muted-foreground">{t("studentsHint")}</p>
          {students.length ? (
            <ul className="divide-y rounded-xl border">
              {students.map((row) => (
                <li key={row.platformAccount}>
                  <Link href={platformHref(subdomain, `/students/${row.platformAccount}`)} className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted/30">
                    <span className="min-w-0 flex-1 truncate font-medium">{row.name}</span>
                    <span className="text-xs text-muted-foreground">{t("examsCount", { count: row.exams })}</span>
                    <span className="w-12 text-end font-semibold text-destructive tabular-nums">{pct(row.average)}%</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t("studentsEmpty")}</p>
          )}
        </section>
      </div>
    </div>
  );
}
