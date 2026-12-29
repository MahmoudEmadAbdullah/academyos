"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconAffiliate, IconCircleCheck, IconEye, IconPlayerPause, IconUsersGroup } from "@easy-edu/icons";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { StatCard } from "@/components/custom/stat-card";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { AFFILIATE_STATUSES, type Affiliate, type AffiliateStatus, percentOf, useAffiliates } from "../_hooks/use-affiliates";
import { AffiliateStatusBadge, CURRENCY, FilterChips, IdentityCell, pagerOf } from "./shared";

const FILTERS: (AffiliateStatus | null)[] = [null, ...AFFILIATE_STATUSES];

export function AffiliatesView() {
  const t = useTranslations("affiliates");
  const format = useFormatter();
  const money = useMoneyFormat();
  const date = useDateFormat();
  const [status, setStatus] = useState<AffiliateStatus | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const list = useAffiliates({ status, search, page });
  const counts = list.data?.counts;

  const columns: DataColumn<Affiliate>[] = [
    { key: "user", label: t("col.affiliate"), primary: true, render: (row) => <IdentityCell identity={row.user} /> },
    { key: "rate", label: t("col.rate"), render: (row) => <span className="tabular-nums">{format.number(percentOf(row.rateBps))}٪</span> },
    {
      key: "signups",
      label: t("col.signups"),
      render: (row) => (
        <span className="tabular-nums">
          {format.number(row.signups)} <span className="text-muted-foreground">/ {format.number(row.converted)}</span>
        </span>
      ),
    },
    { key: "earned", label: t("col.earned"), render: (row) => <span className="font-semibold tabular-nums">{money(row.totals.earnedMinor, CURRENCY)}</span> },
    { key: "available", label: t("col.available"), render: (row) => <span className="tabular-nums">{money(row.totals.availableMinor, CURRENCY)}</span> },
    { key: "status", label: t("col.status"), render: (row) => <AffiliateStatusBadge status={row.status} /> },
    { key: "date", label: t("col.joined"), render: (row) => <span className="text-muted-foreground">{date.long(row.createdAt, "")}</span> },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) => (
        <Button size="sm" variant="outline" nativeButton={false} render={<Link href={`/affiliates/${row._id}`} />}>
          <IconEye data-icon="inline-start" />
          {t("details")}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("stats.all")} value={format.number(counts?.all ?? 0)} icon={IconUsersGroup} loading={list.isPending} />
        <StatCard label={t("status.active")} value={format.number(counts?.active ?? 0)} icon={IconCircleCheck} loading={list.isPending} />
        <StatCard label={t("status.suspended")} value={format.number(counts?.suspended ?? 0)} icon={IconPlayerPause} tone="warning" loading={list.isPending} />
        <StatCard label={t("status.closed")} value={format.number(counts?.closed ?? 0)} icon={IconAffiliate} loading={list.isPending} />
      </div>

      <ListCard
        toolbar={
          <>
            <ToolbarSearch
              value={search}
              onValueChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder={t("searchPlaceholder")}
            />
            <FilterChips
              options={FILTERS}
              value={status}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
              label={t("filterLabel")}
              labelOf={(value) => (value ? t(`status.${value}`) : t("all"))}
              countOf={(value) => (counts ? (value ? counts[value] : counts.all) : undefined)}
            />
          </>
        }
      >
        <DataTable
          columns={columns}
          data={list.data?.data ?? []}
          rowKey={(row) => row._id}
          isLoading={list.isPending}
          isFetching={list.isFetching}
          error={list.error}
          onRetry={() => list.refetch()}
          caption={t("title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconAffiliate} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
              </div>
            </div>
          }
          pagination={pagerOf(list.data?.pagination)}
          onPageChange={setPage}
        />
      </ListCard>
    </div>
  );
}
