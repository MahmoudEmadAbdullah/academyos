"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";

import { type Dimension, useMarketingOptions, useMarketingOverview } from "../_hooks/use-marketing";
import { BreakdownTable, DailyChart, ErrorState, Funnel, Journeys, KpiRow, ReportNotes } from "./report-parts";
import { FilterChips, ReportControls, useReportSettings } from "./shared";

const TABS: Dimension[] = ["source", "campaign", "heard_from", "segment", "students", "content", "audience", "medium", "page", "client"];
const WITH_COST = new Set<Dimension>(["source", "campaign"]);
const WITH_CLICKS = new Set<Dimension>(["source", "campaign", "content", "audience", "medium"]);

export function OverviewView() {
  const t = useTranslations("marketing");
  const [settings, setSettings] = useReportSettings();
  const [tab, setTab] = useState<Dimension>("source");
  const report = useMarketingOverview(settings);
  const options = useMarketingOptions();
  const data = report.data;
  const dimension = data?.dimensions.find((item) => item.dimension === tab);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("overview.title")}
        subtitle={t("overview.subtitle")}
        actions={
          <ReportControls
            settings={settings}
            onChange={setSettings}
            internalUsers={data?.internalUsers}
            fetching={report.isFetching}
            onRefresh={() => report.refetch()}
          />
        }
      />

      {report.isError && !data ? (
        <ErrorState message={report.error?.message} onRetry={() => report.refetch()} />
      ) : (
        <div className={cn("space-y-6 transition-opacity", report.isPlaceholderData && "opacity-60")}>
          <KpiRow totals={data?.totals} previous={data?.previous} loading={report.isPending} />
          <ReportNotes report={data} minSample={options.data?.minSample} />
          <Funnel metrics={data?.totals} />
          {data && <DailyChart daily={data.daily} />}

          <ListCard
            toolbar={
              <FilterChips
                options={TABS}
                value={tab}
                onChange={(value) => value && setTab(value)}
                label={t("overview.breakdown")}
                labelOf={(value) => (value ? t(`dimension.${value}`) : "")}
              />
            }
          >
            {dimension ? (
              <BreakdownTable
                dimension={tab}
                rows={dimension.rows}
                truncated={dimension.truncated}
                showCost={WITH_COST.has(tab)}
                showClicks={WITH_CLICKS.has(tab)}
                linkOf={tab === "campaign" ? (row) => (row.registered && row.key !== "none" ? `/marketing/campaigns/${row.key}` : null) : undefined}
              />
            ) : (
              <div className="h-40" />
            )}
          </ListCard>

          {data && <Journeys journeys={data.journeys} />}
        </div>
      )}
    </div>
  );
}
