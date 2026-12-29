"use client";

import { useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconBolt, IconCircleCheck, IconClockHour4, IconMessageCircle, IconMessages, IconSparkles, IconUsers } from "@easy-edu/icons";

import { PageHeader } from "@/components/custom/page-header";
import { StatCard } from "@/components/custom/stat-card";
import { TeamToggle } from "@/components/custom/team-toggle";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { useCommunityOverview } from "../_hooks/use-community";

export function OverviewView() {
  const t = useTranslations("community.overview");
  const locale = useLocale();
  const format = useFormatter();
  const [includeInternal, setIncludeInternal] = useState(false);
  const overview = useCommunityOverview(includeInternal);
  const data = overview.data;
  const pct = (part: number, whole: number) => (whole ? format.number(part / whole, { style: "percent", maximumFractionDigits: 0 }) : "—");
  const max = Math.max(1, ...(data?.topCategories.map((row) => row.posts) ?? [1]));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={<TeamToggle checked={includeInternal} onChange={setIncludeInternal} team={data ? { internalPlatforms: 0, internalUsers: data.internalMembers } : null} />}
      />

      {overview.isPending || !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t("members")} value={format.number(data.members)} hint={t("activeMembers", { count: data.activeMembers })} icon={IconUsers} />
            <StatCard label={t("posts")} value={format.number(data.posts)} hint={t("answers", { count: data.answers })} icon={IconMessages} />
            <StatCard
              label={t("answeredWithin24h")}
              value={pct(data.answeredWithin24h, data.questions)}
              hint={t("ofQuestions", { count: data.questions })}
              icon={IconBolt}
              progress={data.questions ? data.answeredWithin24h / data.questions : undefined}
            />
            <StatCard
              label={t("firstAnswer")}
              value={data.medianFirstAnswerHours === null ? "—" : t("hours", { count: data.medianFirstAnswerHours })}
              hint={t("firstAnswerHint")}
              icon={IconClockHour4}
            />
            <StatCard label={t("solved")} value={pct(data.solved, data.questions)} hint={t("solvedHint", { count: data.solved })} icon={IconCircleCheck} />
            <StatCard label={t("aiDecided")} value={format.number(data.ai.decided)} hint={t("aiReview", { count: data.ai.review })} icon={IconSparkles} />
            <StatCard
              label={t("aiOverturned")}
              value={pct(data.ai.overturned, data.ai.decided)}
              hint={t("aiOverturnedHint", { count: data.ai.overturned })}
              icon={IconMessageCircle}
              tone={data.ai.decided && data.ai.overturned / data.ai.decided > 0.1 ? "warning" : "default"}
            />
          </section>

          <section className="rounded-2xl border bg-card p-5">
            <h2 className="font-semibold">{t("topCategories")}</h2>
            <p className="text-xs text-muted-foreground">{t("topCategoriesHint")}</p>
            {data.topCategories.length ? (
              <ul className="mt-4 space-y-3">
                {data.topCategories.map((row) => (
                  <li key={row.key} className="grid grid-cols-[10rem_1fr_auto] items-center gap-3 text-sm">
                    <span className="truncate">{locale === "ar" ? row.name.ar : row.name.en}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-muted">
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${(row.posts / max) * 100}%` }} />
                    </span>
                    <span className="tabular-nums text-muted-foreground">{format.number(row.posts)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">{t("noData")}</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
