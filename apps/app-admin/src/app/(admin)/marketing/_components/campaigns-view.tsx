"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconEye, IconPlus, IconSpeakerphone } from "@easy-edu/icons";
import { cn } from "cn";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";

import { CAMPAIGN_STATUSES, type Campaign, type CampaignStatus, useMarketingCampaigns } from "../_hooks/use-marketing";
import { CampaignDialog } from "./campaign-dialog";
import { CampaignStatusBadge, FilterChips, ReportControls, useMetricFormat, useReportSettings } from "./shared";

const FILTERS: (CampaignStatus | null)[] = [null, ...CAMPAIGN_STATUSES];

export function CampaignsView() {
  const t = useTranslations("marketing");
  const fmt = useMetricFormat();
  const router = useRouter();
  const { can } = useAdmin();
  const [settings, setSettings] = useReportSettings();
  const [status, setStatus] = useState<CampaignStatus | null>("active");
  const [creating, setCreating] = useState(false);
  const list = useMarketingCampaigns(settings, status);
  const rows = [...(list.data?.data ?? [])].sort((a, b) => (b.metrics?.customers ?? 0) - (a.metrics?.customers ?? 0) || (b.metrics?.signups ?? 0) - (a.metrics?.signups ?? 0));

  const columns: DataColumn<Campaign>[] = [
    {
      key: "name",
      label: t("col.campaign"),
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <Link href={`/marketing/campaigns/${row._id}`} className="truncate font-medium hover:underline">
            {row.name}
          </Link>
          <p className="text-xs text-muted-foreground">
            <bdi className="font-mono">{row.code}</bdi> · {t("linksCount", { count: row.linksCount })}
          </p>
        </div>
      ),
    },
    { key: "status", label: t("col.status"), render: (row) => <CampaignStatusBadge status={row.status} /> },
    { key: "visitors", label: t("col.visitors"), num: true, sortValue: (row) => row.metrics?.visitors ?? 0, render: (row) => fmt.number(row.metrics?.visitors ?? 0) },
    { key: "signups", label: t("col.signups"), num: true, sortValue: (row) => row.metrics?.signups ?? 0, render: (row) => <span className="font-semibold">{fmt.number(row.metrics?.signups ?? 0)}</span> },
    { key: "customers", label: t("col.customers"), num: true, sortValue: (row) => row.metrics?.customers ?? 0, render: (row) => fmt.number(row.metrics?.customers ?? 0) },
    { key: "revenue", label: t("col.revenue"), num: true, sortValue: (row) => row.metrics?.firstRevenueMinor ?? 0, render: (row) => fmt.money(row.metrics?.firstRevenueMinor ?? 0) },
    {
      key: "cost",
      label: t("col.costBudget"),
      num: true,
      sortValue: (row) => row.metrics?.costMinor ?? 0,
      render: (row) => (
        <span>
          {fmt.money(row.metrics?.costMinor || null)}
          {row.budgetMinor != null && <span className="text-xs text-muted-foreground"> / {fmt.money(row.budgetMinor)}</span>}
        </span>
      ),
    },
    { key: "cac", label: t("col.cac"), num: true, sortValue: (row) => row.metrics?.cacMinor ?? Number.MAX_SAFE_INTEGER, render: (row) => fmt.money(row.metrics?.cacMinor ?? null) },
    {
      key: "roas",
      label: t("col.roas"),
      num: true,
      sortValue: (row) => row.metrics?.roas ?? -1,
      render: (row) => <span className={cn(row.metrics?.roas != null && row.metrics.roas < 1 && "text-warning")}>{fmt.ratio(row.metrics?.roas ?? null)}</span>,
    },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) => (
        <Button size="sm" variant="outline" nativeButton={false} render={<Link href={`/marketing/campaigns/${row._id}`} />}>
          <IconEye data-icon="inline-start" />
          {t("details")}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("campaigns.title")}
        subtitle={t("campaigns.subtitle")}
        actions={
          can("MARKETING_WRITE") && (
            <Button className="h-10" onClick={() => setCreating(true)}>
              <IconPlus data-icon="inline-start" />
              {t("campaigns.create")}
            </Button>
          )
        }
      />

      <ListCard
        toolbar={
          <>
            <ReportControls settings={settings} onChange={setSettings} fetching={list.isFetching} onRefresh={() => list.refetch()} showModel={false} />
            <FilterChips options={FILTERS} value={status} onChange={setStatus} label={t("col.status")} labelOf={(value) => (value ? t(`campaignStatus.${value}`) : t("all"))} />
          </>
        }
      >
        <DataTable
          columns={columns}
          data={rows}
          rowKey={(row) => row._id}
          isLoading={list.isPending}
          isFetching={list.isFetching}
          error={list.error}
          onRetry={() => list.refetch()}
          caption={t("campaigns.title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconSpeakerphone} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("campaigns.emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("campaigns.emptyHint")}</p>
              </div>
            </div>
          }
        />
      </ListCard>

      <CampaignDialog open={creating} target={null} onClose={() => setCreating(false)} onCreated={(id) => router.push(`/marketing/campaigns/${id}`)} />
    </div>
  );
}
