"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconCashOff, IconReceiptOff, IconUsers } from "@easy-edu/icons";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { type DataColumn, DataTable } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import {
  AFFILIATE_PAGE_SIZE,
  type AffiliateCommission,
  type AffiliatePayout,
  type AffiliateReferral,
  type CommissionState,
  type Pagination,
  type PayoutStatus,
  type ReferralStatus,
  useAffiliateCommissions,
  useAffiliatePayouts,
  useAffiliateReferrals,
} from "../_hooks/use-affiliate";
import { CURRENCY } from "./affiliate-view";

const TABS = ["referrals", "commissions", "payouts"] as const;
type Tab = (typeof TABS)[number];

const REFERRAL_BADGE: Record<ReferralStatus, "success" | "muted" | "warning"> = { converted: "success", registered: "muted", review: "warning" };
const STATE_BADGE: Record<CommissionState, "success" | "muted" | "warning" | "destructive" | "default"> = {
  available: "success",
  pending: "default",
  on_hold: "warning",
  reserved: "default",
  paid_out: "muted",
  reversed: "destructive",
};
const PAYOUT_BADGE: Record<PayoutStatus, "success" | "muted" | "warning" | "destructive"> = {
  requested: "warning",
  paid: "success",
  rejected: "destructive",
  cancelled: "muted",
};

function Empty({ icon, title, hint }: { icon: typeof IconUsers; title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-14 text-center">
      <IconBadge icon={icon} size="lg" />
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        <p className="max-w-sm text-sm text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

const pagerOf = (pagination: Pagination | undefined) =>
  pagination
    ? { page: pagination.page, limit: AFFILIATE_PAGE_SIZE, totalItems: pagination.totalItems, totalPages: pagination.totalPages, hasPrev: pagination.hasPrev, hasNext: pagination.hasNext }
    : undefined;

export function RecordsSection() {
  const t = useTranslations("affiliate");
  const money = useMoneyFormat();
  const date = useDateFormat();
  const [tab, setTab] = useState<Tab>("referrals");
  const [pages, setPages] = useState<Record<Tab, number>>({ referrals: 1, commissions: 1, payouts: 1 });
  const setPage = (page: number) => setPages((current) => ({ ...current, [tab]: page }));

  const referrals = useAffiliateReferrals(pages.referrals, tab === "referrals");
  const commissions = useAffiliateCommissions(pages.commissions, tab === "commissions");
  const payouts = useAffiliatePayouts(pages.payouts, tab === "payouts");

  const referralColumns: DataColumn<AffiliateReferral>[] = [
    { key: "name", label: t("records.col.name"), primary: true, render: (row) => <bdi className="font-medium">{row.name || "—"}</bdi> },
    { key: "code", label: t("records.col.code"), render: (row) => <LtrText className="font-mono">{row.code}</LtrText> },
    { key: "via", label: t("records.col.via"), render: (row) => t(`records.via.${row.via}`) },
    {
      key: "status",
      label: t("records.col.status"),
      render: (row) => <Badge variant={REFERRAL_BADGE[row.status]}>{t(`records.referral.${row.status}`)}</Badge>,
    },
    { key: "commission", label: t("records.col.commission"), num: true, render: (row) => (row.commissionMinor ? money(row.commissionMinor, CURRENCY) : "—") },
    { key: "date", label: t("records.col.joined"), num: true, render: (row) => date.long(row.createdAt, "—") },
  ];

  const commissionColumns: DataColumn<AffiliateCommission>[] = [
    {
      key: "name",
      label: t("records.col.name"),
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium">
            <bdi>{row.name || "—"}</bdi>
          </p>
          {row.kind === "clawback" && <p className="text-xs text-muted-foreground">{t("records.clawback")}</p>}
        </div>
      ),
    },
    {
      key: "amount",
      label: t("records.col.amount"),
      num: true,
      render: (row) => (
        <span className={cn("font-semibold", row.amountMinor < 0 && "text-destructive")}>
          {row.amountMinor < 0 ? "− " : ""}
          {money(Math.abs(row.amountMinor), CURRENCY)}
        </span>
      ),
    },
    {
      key: "state",
      label: t("records.col.status"),
      render: (row) => (
        <div className="space-y-1">
          <Badge variant={STATE_BADGE[row.state]}>{t(`records.state.${row.state}`)}</Badge>
          {row.state === "pending" && <p className="text-xs text-muted-foreground">{t("records.availableOn", { date: date.long(row.holdUntil, "") })}</p>}
          {row.state === "reversed" && row.reverseReason && (
            <p className="text-xs text-muted-foreground">{t(`records.reverse.${row.reverseReason}`)}</p>
          )}
        </div>
      ),
    },
    { key: "date", label: t("records.col.date"), num: true, render: (row) => date.long(row.createdAt, "—") },
  ];

  const payoutColumns: DataColumn<AffiliatePayout>[] = [
    {
      key: "kind",
      label: t("records.col.kind"),
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium">{t(`payout.kind.${row.kind}`)}</p>
          {row.target && (
            <p className="text-xs text-muted-foreground">
              {t(`payout.method.${row.target.method}`)}
              {t("sep")}
              <LtrText numeric>{row.target.phone}</LtrText>
            </p>
          )}
        </div>
      ),
    },
    { key: "amount", label: t("records.col.amount"), num: true, render: (row) => <span className="font-semibold">{money(row.amountMinor, CURRENCY)}</span> },
    {
      key: "status",
      label: t("records.col.status"),
      render: (row) => (
        <div className="space-y-1">
          <Badge variant={PAYOUT_BADGE[row.status]}>{t(`payout.status.${row.status}`)}</Badge>
          {row.status === "rejected" && row.rejectReason && <p className="text-xs text-destructive">{row.rejectReason}</p>}
          {row.status === "paid" && row.reference && (
            <p className="text-xs text-muted-foreground">
              {t("records.reference")} <LtrText numeric>{row.reference}</LtrText>
            </p>
          )}
        </div>
      ),
    },
    { key: "date", label: t("records.col.date"), num: true, render: (row) => date.long(row.createdAt, "—") },
  ];

  const common = { onPageChange: setPage, caption: t(`records.tab.${tab}`) };

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("records.title")}>
        {TABS.map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={tab === option}
            onClick={() => setTab(option)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              tab === option ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {t(`records.tab.${option}`)}
          </button>
        ))}
      </div>

      {tab === "referrals" && (
        <DataTable
          {...common}
          columns={referralColumns}
          data={referrals.data?.data ?? []}
          rowKey={(row) => row._id}
          isLoading={referrals.isPending}
          isFetching={referrals.isFetching}
          error={referrals.error}
          onRetry={() => referrals.refetch()}
          emptyState={<Empty icon={IconUsers} title={t("records.empty.referrals")} hint={t("records.empty.referralsHint")} />}
          pagination={pagerOf(referrals.data?.pagination)}
        />
      )}
      {tab === "commissions" && (
        <DataTable
          {...common}
          columns={commissionColumns}
          data={commissions.data?.data ?? []}
          rowKey={(row) => row._id}
          isLoading={commissions.isPending}
          isFetching={commissions.isFetching}
          error={commissions.error}
          onRetry={() => commissions.refetch()}
          emptyState={<Empty icon={IconReceiptOff} title={t("records.empty.commissions")} hint={t("records.empty.commissionsHint")} />}
          pagination={pagerOf(commissions.data?.pagination)}
        />
      )}
      {tab === "payouts" && (
        <DataTable
          {...common}
          columns={payoutColumns}
          data={payouts.data?.data ?? []}
          rowKey={(row) => row._id}
          isLoading={payouts.isPending}
          isFetching={payouts.isFetching}
          error={payouts.error}
          onRetry={() => payouts.refetch()}
          emptyState={<Empty icon={IconCashOff} title={t("records.empty.payouts")} hint={t("records.empty.payoutsHint")} />}
          pagination={pagerOf(payouts.data?.pagination)}
        />
      )}
    </section>
  );
}
