"use client";

import { useState } from "react";
import Link from "next/link";
import {
  type TablerIcon,
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowUpRight,
  IconBulb,
  IconCircleCheck,
  IconInfoCircle,
  IconNotes,
  IconSparkles,
  IconTrendingDown,
  IconTrendingUp,
} from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { IconBadge } from "@/components/custom/icon-badge";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { INSIGHT_ACTION_PATHS, INSIGHT_SCORE_KEYS } from "@/lib/constants/insight-actions.constant";
import { pickText } from "@academyos/frontend-shared/lib/utils/localized-text";
import { platformHref } from "@/lib/utils/platform-path";

import { type PlatformInsight, usePlatformInsights } from "../_hooks/use-platform-insights";

const SEVERITY: Record<PlatformInsight["insights"][number]["severity"], { icon: TablerIcon; className: string }> = {
  GOOD: { icon: IconCircleCheck, className: "text-success" },
  INFO: { icon: IconInfoCircle, className: "text-primary" },
  WARNING: { icon: IconAlertTriangle, className: "text-warning" },
};

const TONES = {
  high: { text: "text-success", bar: "bg-success", glow: "from-success/15" },
  mid: { text: "text-primary", bar: "bg-primary", glow: "from-primary/15" },
  low: { text: "text-warning", bar: "bg-warning", glow: "from-warning/15" },
  none: { text: "text-muted-foreground", bar: "bg-muted-foreground/40", glow: "from-muted" },
} as const;

const toneOf = (score: number | null) =>
  score === null ? TONES.none : score >= 70 ? TONES.high : score >= 40 ? TONES.mid : TONES.low;

export function ScoreRing({ score, size = 76 }: { score: number | null; size?: number }) {
  const stroke = size >= 100 ? 9 : 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const tone = toneOf(score);

  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-muted" />
        {score !== null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            stroke="currentColor"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - score / 100)}
            className={cn("transition-[stroke-dashoffset] duration-700", tone.text)}
          />
        )}
      </svg>
      <span
        className={cn(
          "absolute font-semibold tabular-nums leading-none",
          size >= 100 ? "text-4xl" : "text-2xl",
          score === null && "text-muted-foreground",
        )}
      >
        {score ?? "—"}
      </span>
    </span>
  );
}

export function InsightView() {
  const t = useTranslations("analytics");
  const format = useFormatter();
  const { data, isPending, isError } = usePlatformInsights();
  const [selected, setSelected] = useState<string | null>(null);

  const day = (value: string) =>
    format.dateTime(new Date(value.length === 10 ? `${value}T12:00:00` : value), {
      day: "numeric",
      month: "long",
    });

  if (isError) {
    return <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">{t("error")}</p>;
  }

  if (isPending) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-72 rounded-3xl" />
        ))}
      </div>
    );
  }

  if (!data?.length) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
        <IconBadge icon={IconSparkles} tone="accent" size="lg" />
        <h2 className="mt-4 text-base font-semibold">{t("insight.emptyTitle")}</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{t("insight.emptyHint")}</p>
      </div>
    );
  }

  const open = selected ? data.find((row) => row._id === selected) : undefined;

  if (open) {
    return <InsightDetail insight={open} day={day} onBack={() => setSelected(null)} />;
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {data.map((insight, index) => (
        <InsightCard
          key={insight._id}
          insight={insight}
          previous={data[index + 1]}
          latest={index === 0}
          day={day}
          onOpen={() => setSelected(insight._id)}
        />
      ))}
    </div>
  );
}

function InsightCard({
  insight,
  previous,
  latest,
  day,
  onOpen,
}: {
  insight: PlatformInsight;
  previous?: PlatformInsight;
  latest: boolean;
  day: (value: string) => string;
  onOpen: () => void;
}) {
  const t = useTranslations("analytics");
  const locale = useLocale();
  const { overall } = insight.scores;
  const tone = toneOf(overall);

  const before = previous?.scores.overall ?? null;
  const delta = overall !== null && before !== null ? overall - before : null;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-3xl border bg-card text-start transition-all",
        "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        latest && "border-primary/30 shadow-md",
      )}
    >
      <span
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b to-transparent", tone.glow)}
      />

      <div className="relative flex items-start justify-between gap-3 p-5 pb-4">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {t(`insight.source.${insight.source}`)}
            {latest && (
              <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                {t("insight.latest")}
              </span>
            )}
          </p>
          <h3 className="mt-1.5 text-base font-semibold">{t("insight.weekOf", { date: day(insight.createdAt) })}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("insight.period", { from: day(insight.periodStart), to: day(insight.periodEnd) })}
          </p>

          {delta !== null && delta !== 0 && (
            <p
              className={cn(
                "mt-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
                delta > 0 ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive",
              )}
            >
              {delta > 0 ? <IconTrendingUp className="size-3.5" /> : <IconTrendingDown className="size-3.5" />}
              {t("insight.delta", { points: Math.abs(delta) })}
            </p>
          )}
        </div>

        <ScoreRing score={overall} />
      </div>

      <dl className="relative grid grid-cols-5 gap-2 px-5">
        {INSIGHT_SCORE_KEYS.map((key) => {
          const score = insight.scores[key];
          return (
            <div key={key} className="min-w-0 text-center">
              <dd className="mx-auto flex h-12 w-2 items-end overflow-hidden rounded-full bg-muted">
                {score !== null && (
                  <span
                    className={cn("block w-full rounded-full", toneOf(score).bar)}
                    style={{ height: `${Math.max(score, 6)}%` }}
                  />
                )}
              </dd>
              <dt className="mt-1.5 truncate text-[10px] text-muted-foreground">{t(`insight.score.${key}`)}</dt>
            </div>
          );
        })}
      </dl>

      <p
        className="relative mt-4 line-clamp-3 min-h-[3.9rem] px-5 text-[13px] leading-[1.3rem] text-muted-foreground"
        dir="auto"
      >
        {pickText(insight.summary, locale) ?? t("insight.noText")}
      </p>

      <div className="relative mt-4 flex items-center gap-4 border-t px-5 py-3.5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <IconNotes className="size-4" />
          {t("insight.notesCount", { count: insight.insights.length })}
        </span>
        <span className="inline-flex items-center gap-1">
          <IconBulb className="size-4" />
          {t("insight.recsCount", { count: insight.recommendations.length })}
        </span>
        <span className="ms-auto inline-flex items-center gap-1 font-medium text-primary">
          {t("insight.open")}
          <IconArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 rtl:-scale-x-100" />
        </span>
      </div>
    </button>
  );
}

function InsightDetail({
  insight,
  day,
  onBack,
}: {
  insight: PlatformInsight;
  day: (value: string) => string;
  onBack: () => void;
}) {
  const t = useTranslations("analytics");
  const locale = useLocale();
  const { subdomain } = usePlatform();
  const { overall } = insight.scores;
  const text = (value: unknown) => pickText(value, locale);

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <IconArrowLeft className="size-4 rtl:-scale-x-100" />
        {t("insight.back")}
      </button>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <section className="relative overflow-hidden rounded-3xl border bg-card p-5">
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b to-transparent",
              toneOf(overall).glow,
            )}
          />

          <div className="relative flex flex-col items-center text-center">
            <ScoreRing score={overall} size={128} />
            <p className="mt-3 text-xs text-muted-foreground">{t("insight.overall")}</p>
            <h2 className="mt-1 text-base font-semibold">{t("insight.weekOf", { date: day(insight.createdAt) })}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("insight.period", { from: day(insight.periodStart), to: day(insight.periodEnd) })}
              {" · "}
              {t(`insight.source.${insight.source}`)}
            </p>
          </div>

          <dl className="relative mt-6 space-y-3.5">
            {INSIGHT_SCORE_KEYS.map((key) => {
              const score = insight.scores[key];
              return (
                <div key={key}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <dt>{t(`insight.score.${key}`)}</dt>
                    <dd className="font-semibold tabular-nums">
                      {score ?? <span className="text-xs font-normal text-muted-foreground">{t("insight.noData")}</span>}
                    </dd>
                  </div>
                  <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-muted">
                    {score !== null && (
                      <span
                        className={cn("block h-full rounded-full", toneOf(score).bar)}
                        style={{ width: `${Math.max(score, 2)}%` }}
                      />
                    )}
                  </span>
                </div>
              );
            })}
          </dl>
        </section>

        <div className="min-w-0 space-y-5">
          {insight.summary ? (
            <section className="rounded-3xl border bg-card p-5">
              <h2 className="text-base font-semibold">{t("insight.summaryTitle")}</h2>
              <p className="mt-2 text-sm leading-7 text-muted-foreground" dir="auto">
                {text(insight.summary)}
              </p>
            </section>
          ) : (
            <p className="rounded-2xl border border-dashed bg-card p-4 text-sm text-muted-foreground">
              {t("insight.noText")}
            </p>
          )}

          {insight.insights.length > 0 && (
            <section className="overflow-hidden rounded-3xl border bg-card">
              <h2 className="border-b px-5 py-4 text-base font-semibold">{t("insight.notesTitle")}</h2>
              <ul className="divide-y">
                {insight.insights.map((note) => {
                  const { icon: Icon, className } = SEVERITY[note.severity] ?? SEVERITY.INFO;
                  return (
                    <li key={note.title.ar} className="flex gap-3 px-5 py-3.5">
                      <Icon className={cn("mt-0.5 size-6 shrink-0", className)} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium" dir="auto">{text(note.title)}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground" dir="auto">{text(note.description)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {insight.recommendations.length > 0 && (
            <section className="overflow-hidden rounded-3xl border bg-card">
              <h2 className="border-b px-5 py-4 text-base font-semibold">{t("insight.recommendationsTitle")}</h2>
              <ol className="divide-y">
                {insight.recommendations.map((item, index) => {
                  const path = item.action ? INSIGHT_ACTION_PATHS[item.action] : undefined;
                  return (
                    <li key={item.title.ar} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-primary tabular-nums">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1 basis-56">
                        <p className="text-sm font-medium" dir="auto">{text(item.title)}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground" dir="auto">{text(item.reason)}</p>
                      </div>
                      {path && (
                        <Link
                          href={platformHref(subdomain, path)}
                          className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-secondary/50"
                        >
                          {t(`insight.action.${item.action}`)}
                          <IconArrowUpRight className="size-4 rtl:-scale-x-100" />
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
