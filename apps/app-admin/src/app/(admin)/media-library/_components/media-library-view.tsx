"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertTriangle, IconCalendarStats, IconDatabase, IconFiles, IconGauge } from "@easy-edu/icons";
import { cn } from "cn";

import { type DateRange, DateRangeFilter, lastDays } from "@/components/custom/date-range-filter";
import { IconBadge } from "@/components/custom/icon-badge";
import { TeamToggle } from "@/components/custom/team-toggle";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { splitBytes } from "@/lib/utils/format-bytes";

import { KpiCard } from "../../overview/_components/kpi-card";
import { useMediaOverview } from "../_hooks/use-media-overview";
import { MediaInsights } from "./media-insights";
import { StorageGrowthChart } from "./storage-growth-chart";
import { UploadActivityChart } from "./upload-activity-chart";

export function MediaLibraryView() {
  const t = useTranslations("mediaLibrary");
  const format = useFormatter();
  const [range, setRange] = useState<DateRange>(() => lastDays(14));
  const [includeInternal, setIncludeInternal] = useState(false);
  const overview = useMediaOverview(range, includeInternal);
  const data = overview.data;

  const number = (value: number) => format.number(value);
  const storage = splitBytes(data?.bytes.total ?? 0);
  const average = splitBytes(data?.averageBytes ?? 0);
  const averageSeries = data ? data.bytes.series.map((bytes, index) => (data.files.series[index] ? bytes / data.files.series[index] : 0)) : [];

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border bg-gradient-to-b from-secondary/60 to-card p-6">
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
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
          <Skeleton className="h-[30rem] rounded-2xl" />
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
            <KpiCard label={t("stat.files")} value={number(data.files.total)} total={data.files.total} previous={data.files.previous} series={data.files.series} icon={IconFiles} />
            <KpiCard
              label={t("stat.storage")}
              value={number(storage.amount)}
              unit={storage.unit}
              total={data.bytes.total}
              previous={data.bytes.previous}
              series={data.bytes.series}
              icon={IconDatabase}
            />
            <KpiCard label={t("stat.average")} value={number(average.amount)} unit={average.unit} total={data.averageBytes} series={averageSeries} icon={IconGauge} hint={t("stat.averageHint")} />
            <KpiCard
              label={t("stat.daily")}
              value={number(data.dailyRate)}
              total={data.dailyRate}
              series={data.files.series}
              icon={IconCalendarStats}
              hint={t("stat.dailyHint", { count: data.activeDays })}
            />
          </section>

          <UploadActivityChart days={data.days} files={data.files.series} bytes={data.bytes.series} />

          <div className="grid gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <StorageGrowthChart days={data.days} bytes={data.bytes.series} />
            </div>
            <MediaInsights days={data.days} files={data.files.series} bytes={data.bytes.series} activeDays={data.activeDays} />
          </div>
        </div>
      )}
    </div>
  );
}
