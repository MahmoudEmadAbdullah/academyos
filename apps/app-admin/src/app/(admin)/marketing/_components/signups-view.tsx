"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconUserSearch, IconX } from "@easy-edu/icons";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { ExportCsvButton } from "@academyos/frontend-shared/components/custom/export-csv-button";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

import { IdentityCell } from "../../affiliates/_components/shared";
import { type Signup, type SignupFilters, useMarketingSignups, useSignupsExport } from "../_hooks/use-marketing";
import { FilterChips, ReportControls, useDimensionLabel, useMetricFormat, useReportSettings } from "./shared";

type Toggle = "all" | "yes" | "no";
const TOGGLES: Toggle[] = ["all", "yes", "no"];
const toBool = (value: Toggle) => (value === "all" ? null : value === "yes");
const FILTER_KEYS = ["campaign", "link", "source", "heardFrom", "segment"] as const;

export function SignupsView() {
  const t = useTranslations("marketing");
  const fmt = useMetricFormat();
  const date = useDateFormat();
  const labelOf = useDimensionLabel();
  const router = useRouter();
  const params = useSearchParams();
  const [settings, setSettings] = useReportSettings();
  const [paid, setPaid] = useState<Toggle>("all");
  const [tracked, setTracked] = useState<Toggle>("all");
  const [page, setPage] = useState(1);
  const filters: SignupFilters = { tracked: toBool(tracked), paid: toBool(paid) };
  for (const key of FILTER_KEYS) {
    const value = params.get(key);
    if (value) filters[key] = value;
  }
  const active = FILTER_KEYS.filter((key) => params.get(key));
  const list = useMarketingSignups(settings, filters, page);
  const exportAll = useSignupsExport();

  const campaignOf = (row: Signup) => (settings.model === "first" ? row.firstCampaign : row.campaign);
  const tagOf = (row: Signup) => (settings.model === "first" ? row.first : row.last);

  const columns: DataColumn<Signup>[] = [
    { key: "user", label: t("col.person"), primary: true, render: (row) => <IdentityCell identity={row.user} /> },
    { key: "date", label: t("col.registered"), render: (row) => <span className="text-muted-foreground">{date.long(row.registeredAt, "")}</span> },
    {
      key: "source",
      label: t("col.source"),
      render: (row) => {
        const tag = tagOf(row);
        if (!tag?.source) return <span className="text-muted-foreground">{t("none.source")}</span>;
        return (
          <div className="min-w-0 space-y-0.5">
            <p className="truncate">{labelOf("source", tag.source, tag.source)}</p>
            {tag.medium && <p className="truncate text-xs text-muted-foreground">{labelOf("medium", tag.medium, tag.medium)}</p>}
          </div>
        );
      },
    },
    {
      key: "campaign",
      label: t("col.campaign"),
      render: (row) => {
        const campaign = campaignOf(row);
        const code = campaign?.code ?? tagOf(row)?.campaign;
        if (!code) return <span className="text-muted-foreground">—</span>;
        return (
          <div className="min-w-0 space-y-0.5">
            {campaign ? (
              <Link href={`/marketing/campaigns/${campaign._id}`} className="block truncate font-medium text-primary hover:underline">
                {campaign.name}
              </Link>
            ) : (
              <Badge variant="warning">{t("unregistered")}</Badge>
            )}
            <p className="truncate text-xs text-muted-foreground">
              <bdi className="font-mono">{code}</bdi>
              {row.link && (
                <>
                  {" · "}
                  <bdi className="font-mono">/{row.link.code}</bdi>
                </>
              )}
            </p>
          </div>
        );
      },
    },
    {
      key: "heard",
      label: t("col.heardFrom"),
      render: (row) => (row.heardFrom ? labelOf("heard_from", row.heardFrom, row.heardFrom) : <span className="text-muted-foreground">—</span>),
    },
    {
      key: "segment",
      label: t("col.segment"),
      render: (row) =>
        row.segment || row.students ? (
          <div className="space-y-0.5 text-sm">
            {row.segment && <p>{labelOf("segment", row.segment, row.segment)}</p>}
            {row.students && <p className="text-xs text-muted-foreground">{labelOf("students", row.students, row.students)}</p>}
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    { key: "platforms", label: t("col.platformsCount"), num: true, render: (row) => fmt.number(row.platforms) },
    {
      key: "paid",
      label: t("col.paid"),
      render: (row) =>
        row.firstPaidAt ? (
          <div className="space-y-0.5">
            <Badge variant="success">{fmt.money(row.cashMinor)}</Badge>
            <p className="text-xs text-muted-foreground">{date.long(row.firstPaidAt, "")}</p>
          </div>
        ) : (
          <Badge variant="muted">{t("notPaid")}</Badge>
        ),
    },
  ];

  const clearFilter = (key: (typeof FILTER_KEYS)[number]) => {
    const next = new URLSearchParams(params.toString());
    next.delete(key);
    router.replace(`/marketing/signups${next.size ? `?${next}` : ""}`);
    setPage(1);
  };

  const csv = async () => {
    const rows = await exportAll(settings, filters);
    return {
      headers: ["name", "email", "phone", "registered", "source", "medium", "campaign", "campaign_code", "content", "term", "link", "heard_from", "segment", "students", "subject", "referral", "landing", "platforms", "first_paid_at", "cash_egp"],
      rows: rows.map((row) => {
        const tag = tagOf(row);
        return [
          row.user?.fullname,
          row.user?.email,
          row.user?.phone,
          row.registeredAt,
          tag?.source,
          tag?.medium,
          campaignOf(row)?.name,
          tag?.campaign,
          tag?.content,
          tag?.term,
          row.link?.code,
          row.heardFrom,
          row.segment,
          row.students,
          row.subject,
          row.referral,
          row.landing,
          row.platforms,
          row.firstPaidAt,
          row.cashMinor / 100,
        ];
      }),
    };
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t("signups.title")} subtitle={t("signups.subtitle")} actions={<ExportCsvButton label={t("signups.export")} failedLabel={t("signups.exportFailed")} filename="marketing-signups" load={csv} />} />
      <ListCard
        toolbar={
          <div className="flex w-full flex-col gap-3">
            <ReportControls settings={settings} onChange={(next) => (setSettings(next), setPage(1))} fetching={list.isFetching} onRefresh={() => list.refetch()} />
            <div className="flex flex-wrap items-center gap-4">
              <FilterChips options={TOGGLES} value={tracked} onChange={(value) => (setTracked(value ?? "all"), setPage(1))} label={t("signups.tracked")} labelOf={(value) => t(`signups.trackedOption.${value ?? "all"}`)} />
              <FilterChips options={TOGGLES} value={paid} onChange={(value) => (setPaid(value ?? "all"), setPage(1))} label={t("signups.paid")} labelOf={(value) => t(`signups.paidOption.${value ?? "all"}`)} />
            </div>
            {active.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {active.map((key) => (
                  <Button key={key} size="sm" variant="outline" onClick={() => clearFilter(key)}>
                    {t(`signups.filter.${key}`)}: <span dir="auto">{params.get(key)}</span>
                    <IconX data-icon="inline-end" />
                  </Button>
                ))}
              </div>
            )}
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={list.data?.rows ?? []}
          rowKey={(row) => `${row.user?._id ?? ""}-${row.registeredAt}`}
          isLoading={list.isPending}
          isFetching={list.isFetching}
          error={list.error}
          onRetry={() => list.refetch()}
          caption={t("signups.title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconUserSearch} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("signups.emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("signups.emptyHint")}</p>
              </div>
            </div>
          }
          pagination={
            list.data
              ? {
                  page: list.data.page,
                  limit: list.data.limit,
                  totalItems: list.data.total,
                  totalPages: Math.max(1, Math.ceil(list.data.total / list.data.limit)),
                  hasPrev: list.data.page > 1,
                  hasNext: list.data.page * list.data.limit < list.data.total,
                }
              : undefined
          }
          onPageChange={setPage}
        />
      </ListCard>
    </div>
  );
}
