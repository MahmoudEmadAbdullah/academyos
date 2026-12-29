"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconLink, IconPencil, IconUsers } from "@easy-edu/icons";

import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";

import type { Link as CampaignLink } from "../_hooks/use-marketing";
import { LinkDialog } from "./link-dialog";
import { LinkStatusBadge, useMetricFormat } from "./shared";

export function LinksTable({
  links,
  loading,
  fetching,
  error,
  onRetry,
  showCampaign,
}: {
  links: CampaignLink[];
  loading?: boolean;
  fetching?: boolean;
  error?: unknown;
  onRetry?: () => void;
  showCampaign?: boolean;
}) {
  const t = useTranslations("marketing");
  const fmt = useMetricFormat();
  const { can } = useAdmin();
  const [editing, setEditing] = useState<CampaignLink | null>(null);
  const label = (group: "source" | "medium", value: string) => (t.has(`${group}.${value}`) ? t(`${group}.${value}`) : value);

  const columns: DataColumn<CampaignLink>[] = [
    {
      key: "link",
      label: t("col.link"),
      primary: true,
      render: (row) => (
        <div className="min-w-0 space-y-0.5">
          <p className="truncate font-medium">{row.title || row.slug}</p>
          <div className="flex items-center gap-1">
            <span className="truncate font-mono text-xs text-muted-foreground" dir="ltr">
              {row.shortUrl}
            </span>
            <CopyButton value={row.shortUrl} />
          </div>
        </div>
      ),
    },
    ...(showCampaign
      ? ([
          {
            key: "campaign",
            label: t("col.campaign"),
            render: (row) =>
              row.campaign ? (
                <Link href={`/marketing/campaigns/${row.campaign._id}`} className="hover:underline">
                  {row.campaign.name}
                </Link>
              ) : (
                "—"
              ),
          },
        ] as DataColumn<CampaignLink>[])
      : []),
    {
      key: "tag",
      label: t("col.tag"),
      render: (row) => (
        <div className="space-y-0.5 text-sm">
          <p>
            {label("source", row.source)} · {label("medium", row.medium)}
          </p>
          {(row.content || row.audience) && <p className="text-xs text-muted-foreground">{[row.content?.name, row.audience?.name].filter(Boolean).join(" · ")}</p>}
        </div>
      ),
    },
    { key: "status", label: t("col.status"), render: (row) => <LinkStatusBadge status={row.status} /> },
    { key: "visitors", label: t("col.visitors"), num: true, sortValue: (row) => row.metrics?.visitors ?? 0, render: (row) => fmt.number(row.metrics?.visitors ?? 0) },
    { key: "signups", label: t("col.signups"), num: true, sortValue: (row) => row.metrics?.signups ?? 0, render: (row) => <span className="font-semibold">{fmt.number(row.metrics?.signups ?? 0)}</span> },
    { key: "rate", label: t("col.signupRate"), num: true, sortValue: (row) => row.metrics?.signupRate ?? -1, render: (row) => fmt.percent(row.metrics?.signupRate ?? null) },
    { key: "customers", label: t("col.customers"), num: true, sortValue: (row) => row.metrics?.customers ?? 0, render: (row) => fmt.number(row.metrics?.customers ?? 0) },
    { key: "revenue", label: t("col.revenue"), num: true, sortValue: (row) => row.metrics?.firstRevenueMinor ?? 0, render: (row) => fmt.money(row.metrics?.firstRevenueMinor ?? 0) },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) => (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" nativeButton={false} render={<Link href={`/marketing/signups?link=${row._id}`} />}>
            <IconUsers data-icon="inline-start" />
            {t("people")}
          </Button>
          {can("MARKETING_WRITE") && (
            <Button size="sm" variant="outline" onClick={() => setEditing(row)}>
              <IconPencil data-icon="inline-start" />
              {t("edit")}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        data={links}
        rowKey={(row) => row._id}
        isLoading={loading}
        isFetching={fetching}
        error={error}
        onRetry={onRetry}
        caption={t("links.title")}
        emptyState={
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconBadge icon={IconLink} size="lg" />
            <div className="space-y-1">
              <p className="font-medium">{t("links.emptyTitle")}</p>
              <p className="max-w-sm text-sm text-muted-foreground">{t("links.emptyHint")}</p>
            </div>
          </div>
        }
      />
      <LinkDialog open={Boolean(editing)} target={editing} onClose={() => setEditing(null)} />
    </>
  );
}
