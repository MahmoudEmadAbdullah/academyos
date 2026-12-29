"use client";

import Link from "next/link";
import { IconArrowUpRight, IconSparkles } from "@easy-edu/icons";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { pickText } from "@academyos/frontend-shared/lib/utils/localized-text";
import { platformHref } from "@/lib/utils/platform-path";

import { ScoreRing } from "../analytics/_components/insight-view";
import { usePlatformInsights } from "../analytics/_hooks/use-platform-insights";

export function InsightTeaser({ subdomain }: { subdomain: string }) {
  const t = useTranslations("overview");
  const ta = useTranslations("assistant");
  const format = useFormatter();
  const locale = useLocale();
  const { data, isPending, isError } = usePlatformInsights();

  if (isError || isPending) return null;

  const insight = data?.[0];
  const href = platformHref(subdomain, "/analytics?tab=insight");

  if (!insight) {
    return (
      <section className="rounded-2xl border border-dashed bg-card p-5">
        <IconSparkles className="size-6 text-icon" aria-hidden="true" />
        <h2 className="mt-3 text-base font-semibold">{t("score.emptyTitle")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("score.emptyHint")}</p>
      </section>
    );
  }

  const stage = ta.has(`stage.${insight.stage}`) ? ta(`stage.${insight.stage}`) : null;

  return (
    <Link
      href={href}
      className="group relative block overflow-hidden rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary/10 to-transparent"
      />

      <div className="relative flex items-center gap-4">
        <ScoreRing score={insight.scores.overall} size={84} />
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{t("score.title")}</p>
          <p className="mt-0.5 text-base font-semibold">{t("score.latest")}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {format.dateTime(new Date(insight.createdAt), { day: "numeric", month: "long" })}
          </p>
          {stage && (
            <p className="mt-2 inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-primary">
              {t("score.stage", { stage })}
            </p>
          )}
        </div>
      </div>

      {pickText(insight.summary, locale) && (
        <p className="relative mt-4 line-clamp-3 text-sm leading-6 text-muted-foreground" dir="auto">
          {pickText(insight.summary, locale)}
        </p>
      )}

      <span className="relative mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
        {t("score.open")}
        <IconArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 rtl:-scale-x-100" />
      </span>
    </Link>
  );
}
