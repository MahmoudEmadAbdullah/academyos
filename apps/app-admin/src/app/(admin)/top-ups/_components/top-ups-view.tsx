"use client";

import { useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconBan, IconCircleCheck, IconCircleX, IconClockHour4, IconEye, IconReceiptOff } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { StatCard } from "@/components/custom/stat-card";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import {
  TOP_UPS_PAGE_SIZE,
  type TopUpRequest,
  type TopUpStatus,
  useTopUpCounts,
  useTopUpRequests,
} from "../_hooks/use-top-ups";
import { ReviewDialog } from "./review-dialog";

const STATUS_BADGE = { AWAITING_REVIEW: "warning", APPROVED: "success", REJECTED: "destructive", CANCELLED: "muted" } as const;
const FILTERS: (TopUpStatus | null)[] = ["AWAITING_REVIEW", "APPROVED", "REJECTED", "CANCELLED", null];
const CURRENCY = "EGP";

export function TopUpsView() {
  const t = useTranslations("topUps");
  const locale = useLocale();
  const format = useFormatter();
  const date = useDateFormat();
  const money = useMoneyFormat();
  const { can } = useAdmin();
  const [status, setStatus] = useState<TopUpStatus | null>("AWAITING_REVIEW");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<TopUpRequest | null>(null);

  const requests = useTopUpRequests(status, page);
  const counts = useTopUpCounts();
  const count = (key: TopUpStatus) => format.number(counts.data?.[key] ?? 0);
  const total = requests.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / TOP_UPS_PAGE_SIZE));

  const columns: DataColumn<TopUpRequest>[] = [
    {
      key: "user",
      label: t("col.user"),
      primary: true,
      render: (row) => (
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar name={row.user?.name} shape="rounded" className="size-8" />
          <div className="min-w-0">
            <p className="truncate font-medium">{row.user?.name ?? "—"}</p>
            <p className="truncate text-xs text-muted-foreground">
              <LtrText numeric={!row.user?.email}>{row.user?.email ?? row.user?.phone ?? ""}</LtrText>
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "amount",
      label: t("col.amount"),
      render: (row) => <span className="font-semibold tabular-nums">{money(row.approvedMinor ?? row.amountMinor, CURRENCY)}</span>,
    },
    {
      key: "method",
      label: t("col.method"),
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate">{locale === "en" ? row.methodLabel.en || row.methodLabel.ar : row.methodLabel.ar}</p>
          <p className="text-xs text-muted-foreground">
            {t("from")} <LtrText numeric>{row.senderNumber}</LtrText>
          </p>
        </div>
      ),
    },
    {
      key: "purpose",
      label: t("col.purpose"),
      render: (row) =>
        row.purpose === "SUBSCRIPTION" ? (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <Badge>{t("purpose.SUBSCRIPTION", { plan: row.planKey ?? "" })}</Badge>
            {row.promoCode && <Badge variant="success">{row.promoCode}</Badge>}
          </span>
        ) : (
          <Badge variant="muted">{t("purpose.WALLET")}</Badge>
        ),
    },
    { key: "date", label: t("col.date"), render: (row) => <span className="text-muted-foreground">{date.long(row.createdAt, "")}</span> },
    {
      key: "status",
      label: t("col.status"),
      render: (row) => (
        <Badge variant={STATUS_BADGE[row.status]}>
          <BadgeDot />
          {t(`status.${row.status}`)}
        </Badge>
      ),
    },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) => (
        <Button size="sm" variant={row.status === "AWAITING_REVIEW" ? "default" : "outline"} onClick={() => setOpen(row)}>
          <IconEye data-icon="inline-start" />
          {row.status === "AWAITING_REVIEW" && can("BILLING_WRITE") ? t("review") : t("details")}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("status.AWAITING_REVIEW")} value={count("AWAITING_REVIEW")} icon={IconClockHour4} tone="warning" loading={counts.isPending} />
        <StatCard label={t("status.APPROVED")} value={count("APPROVED")} icon={IconCircleCheck} loading={counts.isPending} />
        <StatCard label={t("status.REJECTED")} value={count("REJECTED")} icon={IconCircleX} loading={counts.isPending} />
        <StatCard label={t("status.CANCELLED")} value={count("CANCELLED")} icon={IconBan} loading={counts.isPending} />
      </div>

      <ListCard
        toolbar={
          <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("filterLabel")}>
            {FILTERS.map((option) => (
              <button
                key={option ?? "all"}
                type="button"
                role="tab"
                aria-selected={status === option}
                onClick={() => {
                  setStatus(option);
                  setPage(1);
                }}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  status === option
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {option ? t(`status.${option}`) : t("all")}
                {option && counts.data && (
                  <span className={cn("rounded-full px-1.5 text-xs tabular-nums", status === option ? "bg-white/20" : "bg-muted")}>
                    {counts.data[option]}
                  </span>
                )}
              </button>
            ))}
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={requests.data?.requests ?? []}
          rowKey={(row) => row._id}
          isLoading={requests.isPending}
          isFetching={requests.isFetching}
          error={requests.error}
          onRetry={() => requests.refetch()}
          caption={t("title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconReceiptOff} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{status === "AWAITING_REVIEW" ? t("emptyPendingTitle") : t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  {status === "AWAITING_REVIEW" ? t("emptyPendingHint") : t("emptyHint")}
                </p>
              </div>
            </div>
          }
          pagination={
            requests.data
              ? { page, limit: TOP_UPS_PAGE_SIZE, totalItems: total, totalPages, hasPrev: page > 1, hasNext: page < totalPages }
              : undefined
          }
          onPageChange={setPage}
        />
      </ListCard>

      <ReviewDialog request={open} currency={CURRENCY} onClose={() => setOpen(null)} />
    </div>
  );
}
