"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconArrowRight, IconPencil, IconPlus, IconReceipt, IconUsers } from "@easy-edu/icons";
import { cn } from "cn";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { type Cost, type Dimension, useMarketingCampaign, useMarketingOptions, useVoidCost } from "../_hooks/use-marketing";
import { CampaignDialog } from "./campaign-dialog";
import { CostDialog } from "./cost-dialog";
import { LinkDialog } from "./link-dialog";
import { LinksTable } from "./links-table";
import { BreakdownTable, DailyChart, ErrorState, Funnel, KpiRow, ReportNotes } from "./report-parts";
import { CampaignStatusBadge, FilterChips, ReportControls, useMetricFormat, useReportSettings } from "./shared";

const TABS: Dimension[] = ["link", "content", "audience", "source", "heard_from", "segment", "students", "page"];

export function CampaignDetailView({ id }: { id: string }) {
  const t = useTranslations("marketing");
  const fmt = useMetricFormat();
  const date = useDateFormat();
  const { can } = useAdmin();
  const canWrite = can("MARKETING_WRITE");
  const [settings, setSettings] = useReportSettings(90);
  const [tab, setTab] = useState<Dimension>("link");
  const [editing, setEditing] = useState(false);
  const [creatingLink, setCreatingLink] = useState(false);
  const [addingCost, setAddingCost] = useState(false);
  const detail = useMarketingCampaign(id, settings);
  const options = useMarketingOptions();
  const voidCost = useVoidCost();
  const data = detail.data;
  const report = data?.report;
  const dimension = report?.dimensions.find((item) => item.dimension === tab);
  const linkName = (linkId: string | null) => (linkId ? (data?.links.find((link) => link._id === linkId)?.slug ?? "—") : t("costs.wholeCampaign"));

  if (detail.isError && !data) return <ErrorState message={detail.error?.message} onRetry={() => detail.refetch()} />;

  const costColumns: DataColumn<Cost>[] = [
    { key: "period", label: t("costs.period"), primary: true, render: (row) => <span dir="ltr">{row.from === row.to ? row.from : `${row.from} → ${row.to}`}</span> },
    { key: "target", label: t("costs.target"), render: (row) => <span className="font-mono text-xs">{linkName(row.link)}</span> },
    {
      key: "amount",
      label: t("costs.amount"),
      num: true,
      render: (row) => <span className={cn("font-semibold", row.voidedAt && "text-muted-foreground line-through")}>{fmt.money(row.amountMinor)}</span>,
    },
    { key: "note", label: t("costs.note"), render: (row) => <span className="text-muted-foreground">{row.note ?? "—"}</span> },
    { key: "date", label: t("costs.added"), render: (row) => <span className="text-muted-foreground">{date.long(row.createdAt, "")}</span> },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) =>
        row.voidedAt ? (
          <Badge variant="muted">{t("costs.voided")}</Badge>
        ) : canWrite ? (
          <Button size="sm" variant="outline" className="border-destructive/40 text-destructive" disabled={voidCost.isPending} onClick={() => voidCost.mutate({ id: row._id })}>
            {t("costs.void")}
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <Link href="/marketing/campaigns" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <IconArrowRight className="size-4 ltr:rotate-180" aria-hidden="true" />
        {t("campaigns.back")}
      </Link>

      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {data?.campaign.name ?? "…"}
            {data && <CampaignStatusBadge status={data.campaign.status} />}
          </span>
        }
        subtitle={
          data && (
            <span className="flex flex-wrap gap-x-3 gap-y-1">
              <span className="font-mono" dir="ltr">
                utm_campaign={data.campaign.code}
              </span>
              {(data.campaign.startsOn || data.campaign.endsOn) && (
                <span dir="ltr">
                  {data.campaign.startsOn ?? "…"} → {data.campaign.endsOn ?? "…"}
                </span>
              )}
              {data.campaign.budgetMinor != null && <span>{t("campaigns.budget", { amount: fmt.money(data.campaign.budgetMinor) })}</span>}
            </span>
          )
        }
        actions={
          <>
            <Button variant="outline" className="h-10" nativeButton={false} render={<Link href={`/marketing/signups?campaign=${id}`} />}>
              <IconUsers data-icon="inline-start" />
              {t("people")}
            </Button>
            {canWrite && data && (
              <Button variant="outline" className="h-10" onClick={() => setEditing(true)}>
                <IconPencil data-icon="inline-start" />
                {t("edit")}
              </Button>
            )}
          </>
        }
      />
      {data?.campaign.goal && <p className="max-w-3xl text-sm text-muted-foreground">{data.campaign.goal}</p>}

      <ReportControls settings={settings} onChange={setSettings} internalUsers={report?.internalUsers} fetching={detail.isFetching} onRefresh={() => detail.refetch()} />

      <div className={cn("space-y-6 transition-opacity", detail.isPlaceholderData && "opacity-60")}>
        <KpiRow totals={report?.totals} previous={report?.previous} loading={detail.isPending} />
        <ReportNotes report={report} minSample={options.data?.minSample} />
        <Funnel metrics={report?.totals} />

        <ListCard
          toolbar={
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold">{t("links.title")}</h2>
              {canWrite && data?.campaign.status === "active" && (
                <Button size="sm" onClick={() => setCreatingLink(true)}>
                  <IconPlus data-icon="inline-start" />
                  {t("links.create")}
                </Button>
              )}
            </div>
          }
        >
          <LinksTable links={data?.links ?? []} loading={detail.isPending} />
        </ListCard>

        {report && <DailyChart daily={report.daily} />}

        <ListCard
          toolbar={
            <FilterChips options={TABS} value={tab} onChange={(value) => value && setTab(value)} label={t("overview.breakdown")} labelOf={(value) => (value ? t(`dimension.${value}`) : "")} />
          }
        >
          {dimension && (
            <BreakdownTable
              dimension={tab}
              rows={dimension.rows}
              truncated={dimension.truncated}
              showCost={tab === "link" || tab === "source"}
              showClicks={["link", "content", "audience", "source"].includes(tab)}
              linkOf={(row) => (row.key === "none" ? null : tab === "link" ? `/marketing/signups?link=${row.key}` : null)}
            />
          )}
        </ListCard>

        <ListCard
          toolbar={
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <IconBadge icon={IconReceipt} size="sm" />
                {t("costs.title")}
              </h2>
              {canWrite && data && (
                <Button size="sm" onClick={() => setAddingCost(true)}>
                  <IconPlus data-icon="inline-start" />
                  {t("costs.add")}
                </Button>
              )}
            </div>
          }
        >
          <DataTable
            columns={costColumns}
            data={data?.costs ?? []}
            rowKey={(row) => row._id}
            isLoading={detail.isPending}
            caption={t("costs.title")}
            emptyState={
              <div className="flex flex-col items-center gap-3 py-14 text-center">
                <IconBadge icon={IconReceipt} size="lg" />
                <div className="space-y-1">
                  <p className="font-medium">{t("costs.emptyTitle")}</p>
                  <p className="max-w-sm text-sm text-muted-foreground">{t("costs.emptyHint")}</p>
                </div>
              </div>
            }
          />
        </ListCard>
      </div>

      {data && (
        <>
          <CampaignDialog open={editing} target={data.campaign} onClose={() => setEditing(false)} />
          <LinkDialog open={creatingLink} target={null} campaign={data.campaign} onClose={() => setCreatingLink(false)} />
          <CostDialog open={addingCost} campaignId={id} links={data.links} onClose={() => setAddingCost(false)} />
        </>
      )}
    </div>
  );
}
