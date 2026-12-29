"use client";

import { useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconAlertTriangle, IconCash, IconCoins, IconReceipt2 } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { StatCard } from "@/components/custom/stat-card";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { PAYMENTS_PAGE_SIZE, PAYMENT_SOURCES, type PaymentFilter, type PaymentRow, type PaymentStatus, usePayments } from "../_hooks/use-payments";

const STATUS_BADGE: Record<PaymentStatus, "success" | "default" | "destructive" | "muted" | "warning"> = {
  PAID: "success",
  PENDING: "default",
  FAILED: "destructive",
  EXPIRED: "muted",
  CANCELLED: "muted",
  REFUNDED: "warning",
};

export function PaymentsView() {
  const t = useTranslations("payments");
  const locale = useLocale();
  const format = useFormatter();
  const money = useMoneyFormat();
  const date = useDateFormat();

  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<PaymentFilter | null>(null);
  const payments = usePayments(page, filter);
  const totals = payments.data?.totals;

  const columns: DataColumn<PaymentRow>[] = [
    {
      key: "payer",
      label: t("col.payer"),
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.user?.fullname ?? "—"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {row.platform ? <LtrText>{row.platform.subdomain}</LtrText> : <LtrText numeric={!row.user?.email}>{row.user?.email ?? row.user?.phone ?? ""}</LtrText>}
          </p>
        </div>
      ),
    },
    {
      key: "purpose",
      label: t("col.purpose"),
      render: (row) => (
        <div>
          <p>
            {row.purpose === "SUBSCRIPTION" && row.planKey
              ? t("purpose.plan", { plan: row.planKey })
              : row.purpose === "QUOTA_PACK"
                ? t("purpose.pack", { pack: (locale === "en" ? row.packName?.en : row.packName?.ar) || "—" })
                : t("purpose.WALLET")}
          </p>
          {row.period && <p className="text-xs text-muted-foreground">{t(`period.${row.period}`)}</p>}
          {row.promoCode && (
            <p className="text-xs text-muted-foreground">
              <LtrText>{row.promoCode}</LtrText>
            </p>
          )}
        </div>
      ),
    },
    {
      key: "source",
      label: t("col.source"),
      render: (row) => (
        <div>
          <p>{t(`source.${row.source}`)}</p>
          {row.method && <p className="text-xs text-muted-foreground">{t(`method.${row.method}`)}</p>}
        </div>
      ),
    },
    {
      key: "amount",
      label: t("col.amount"),
      num: true,
      render: (row) => (
        <div className="whitespace-nowrap">
          <p className="font-semibold">{money(row.amountMinor, row.currency)}</p>
          {row.feeMinor > 0 && <p className="text-xs text-muted-foreground">{t("fee", { fee: money(row.feeMinor, row.currency) })}</p>}
        </div>
      ),
    },
    {
      key: "status",
      label: t("col.status"),
      render: (row) => (
        <div className="max-w-64 space-y-1">
          <Badge variant={row.status === "PAID" && row.fulfillmentError ? "warning" : STATUS_BADGE[row.status] ?? "muted"}>
            {row.status === "PAID" && !row.fulfillmentError && <BadgeDot />}
            {t(`status.${row.status}`)}
          </Badge>
          {row.status === "PAID" && row.fulfillmentError && <p className="text-xs text-warning">{row.fulfillmentError}</p>}
          {row.status === "PAID" && !row.fulfilledAt && <p className="text-xs text-warning">{t("notFulfilled")}</p>}
          {row.status !== "PAID" && row.failureReason && <p className="text-xs text-muted-foreground">{row.failureReason}</p>}
        </div>
      ),
    },
    {
      key: "by",
      label: t("col.by"),
      render: (row) =>
        row.actor || row.reason ? (
          <div className="max-w-56">
            {row.actor && <p className="truncate">{row.actor.fullname}</p>}
            {row.reason && <p className="line-clamp-2 text-xs text-muted-foreground">{row.reason}</p>}
          </div>
        ) : row.providerTransactionId ? (
          <span className="text-xs text-muted-foreground">
            <LtrText numeric>{row.providerTransactionId}</LtrText>
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    { key: "date", label: t("col.date"), num: true, render: (row) => <span className="whitespace-nowrap text-muted-foreground">{date.long(row.paidAt ?? row.createdAt)}</span> },
  ];

  const chips: (PaymentFilter | null)[] = [null, ...PAYMENT_SOURCES, "attention"];

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t("stat.paid")} value={money(totals?.paidMinor ?? 0, "EGP")} hint={t("stat.paidHint")} icon={IconCash} loading={payments.isPending} />
        <StatCard label={t("stat.fees")} value={money(totals?.feesMinor ?? 0, "EGP")} hint={t("stat.feesHint")} icon={IconCoins} loading={payments.isPending} />
        <StatCard
          label={t("stat.attention")}
          value={format.number(totals?.attention ?? 0)}
          hint={t("stat.attentionHint")}
          icon={IconAlertTriangle}
          tone={totals?.attention ? "warning" : "default"}
          loading={payments.isPending}
        />
      </section>

      <ListCard
        toolbar={
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("filterLabel")}>
            {chips.map((option) => (
              <button
                key={option ?? "all"}
                type="button"
                aria-pressed={filter === option}
                onClick={() => {
                  setFilter(option);
                  setPage(1);
                }}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  filter === option ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {t(`filter.${option ?? "all"}`)}
                {option === "attention" && totals?.attention ? (
                  <span className={cn("rounded-full px-1.5 text-xs tabular-nums", filter === option ? "bg-white/20" : "bg-muted")}>{totals.attention}</span>
                ) : null}
              </button>
            ))}
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={payments.data?.data ?? []}
          rowKey={(row) => row._id}
          isLoading={payments.isPending}
          isFetching={payments.isFetching}
          error={payments.error}
          onRetry={() => payments.refetch()}
          dimRow={(row) => row.status !== "PAID" && row.status !== "PENDING"}
          caption={t("title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconReceipt2} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{filter ? t("emptyFiltered") : t("emptyHint")}</p>
              </div>
            </div>
          }
          pagination={payments.data?.pagination ?? { page, limit: PAYMENTS_PAGE_SIZE, totalItems: 0, totalPages: 1, hasPrev: false, hasNext: false }}
          onPageChange={setPage}
        />
      </ListCard>
    </div>
  );
}
