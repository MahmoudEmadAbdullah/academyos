"use client";

import { useState } from "react";
import { cn } from "cn";
import { useTranslations } from "next-intl";

import { ActivityView } from "./activity-view";
import { ANALYTICS_TABS, type AnalyticsTab } from "./analytics-tab";
import { AnalyticsView } from "./analytics-view";
import { BlogView } from "./blog-view";
import { CoursesView } from "./courses-view";
import { InsightView } from "./insight-view";
import { LearningView } from "./learning-view";
import { PeriodPicker } from "./period-picker";
import type { AnalyticsPeriod } from "../_hooks/use-platform-analytics";

export function AnalyticsTabs({ initialTab = "numbers" }: { initialTab?: AnalyticsTab }) {
  const t = useTranslations("analytics");
  const [tab, setTab] = useState<AnalyticsTab>(initialTab);
  const [period, setPeriod] = useState<AnalyticsPeriod>("LAST_30_DAYS");
  const hasPeriod = tab === "numbers" || tab === "courses" || tab === "learning" || tab === "blog";

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:border-b">
      <div className="flex gap-4 border-b sm:gap-6 sm:border-b-0" role="tablist">
        {ANALYTICS_TABS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn(
              "-mb-px border-b-2 pb-2.5 text-sm font-medium transition-colors",
              tab === key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t(`tab.${key}`)}
          </button>
        ))}
      </div>
      {hasPeriod && <PeriodPicker value={period} onChange={setPeriod} className="sm:mb-2" />}
      </div>

      {tab === "numbers" ? (
        <AnalyticsView period={period} />
      ) : tab === "courses" ? (
        <CoursesView period={period} />
      ) : tab === "learning" ? (
        <LearningView period={period} />
      ) : tab === "blog" ? (
        <BlogView period={period} />
      ) : tab === "insight" ? (
        <InsightView />
      ) : (
        <ActivityView />
      )}
    </div>
  );
}
