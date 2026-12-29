"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { IconArrowDownLeft, IconArrowUpRight, IconPlus, IconReceipt,
  IconReceiptOff, IconWallet } from "@easy-edu/icons";
import { cn } from "cn";

import { IconBadge } from "@/components/custom/icon-badge";
import { type DataColumn, DataTable } from "@/components/custom/data-table";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import {
  BILLING_PERIODS,
  type BillingPeriod,
  type TopUpRequest,
  type WalletTransaction,
  pick,
} from "@/hooks/billing/billing.types";
import { useTopUpActions, useTopUpRequests, useWallet, useWalletTransactions } from "@/hooks/billing/use-billing";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { BACK_PARAM, safeReturnPath } from "@/lib/utils/return-path";

import { TopUpDialog, type TopUpIntent, type TopUpPack } from "./top-up-dialog";

const STATUS_BADGE = { AWAITING_REVIEW: "warning", APPROVED: "success", REJECTED: "destructive", CANCELLED: "muted" } as const;
const PAGE_SIZE = 15;

export function WalletView() {
  const t = useTranslations("wallet");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const money = useMoneyFormat();
  const date = useDateFormat();
  const confirm = useConfirm();
  const wallet = useWallet();
  const requests = useTopUpRequests();
  const { cancel } = useTopUpActions();
  const [page, setPage] = useState(1);
  const transactions = useWalletTransactions(page, PAGE_SIZE);

  const linked = useMemo<{ amountMinor: number; intent: TopUpIntent | null; pack: TopUpPack | null } | null>(() => {
    const amount = Number(params.get("topup"));
    if (!params.has("topup")) return null;
    const platform = params.get("platform");
    const plan = params.get("plan");
    const period = params.get("period") as BillingPeriod | null;
    const code = params.get("code");
    const intent =
      platform && plan && period && BILLING_PERIODS.includes(period) && /^[a-f0-9]{24}$/i.test(platform)
        ? { platform, plan, period, code: code && /^[A-Za-z0-9_-]{2,40}$/.test(code) ? code : null }
        : null;
    const packKey = params.get("pack");
    const pack =
      !intent && packKey && /^[a-z0-9-]{2,60}$/.test(packKey) && platform && /^[a-f0-9]{24}$/i.test(platform)
        ? { platform, pack: packKey }
        : null;
    return { amountMinor: Number.isFinite(amount) && amount > 0 ? Math.round(amount) : 0, intent, pack };
  }, [params]);
  const [open, setOpen] = useState(Boolean(linked));
  const linkKey = linked ? params.toString() : null;
  const [seenLink, setSeenLink] = useState(linkKey);
  if (linkKey !== seenLink) {
    setSeenLink(linkKey);
    if (linkKey) setOpen(true);
  }
  const back = safeReturnPath(params.get(BACK_PARAM));

  const currency = wallet.data?.currency ?? "EGP";
  const totalPages = Math.max(1, Math.ceil((transactions.data?.total ?? 0) / PAGE_SIZE));

  const close = () => {
    setOpen(false);
    if (linked) router.replace(pathname);
  };

  const followPayment = (id: string) => {
    setOpen(false);
    router.replace(`${back ?? pathname}?payment=${id}&opened=1`);
  };

  const columns: DataColumn<WalletTransaction>[] = [
    {
      key: "reason",
      label: t("tx.reason"),
      primary: true,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          {row.direction === "CREDIT" ? (
            <IconArrowDownLeft className="size-5 shrink-0 text-success" aria-hidden="true" />
          ) : (
            <IconArrowUpRight className="size-6 shrink-0 text-icon" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <p className="font-medium">{t(`reason.${row.reason}`)}</p>
            {row.note && <p className="truncate text-xs text-muted-foreground">{row.note}</p>}
          </div>
        </div>
      ),
    },
    {
      key: "amount",
      label: t("tx.amount"),
      num: true,
      render: (row) => (
        <span className={cn("font-semibold", row.direction === "CREDIT" ? "text-success" : "text-foreground")}>
          {row.direction === "CREDIT" ? "+" : "−"} {money(row.amountMinor, currency)}
        </span>
      ),
    },
    {
      key: "balance",
      label: t("tx.balanceAfter"),
      num: true,
      render: (row) => (row.balanceAfterMinor === null ? "—" : money(row.balanceAfterMinor, currency)),
    },
    { key: "date", label: t("tx.date"), num: true, render: (row) => date.long(row.createdAt, "—") },
  ];

  const withdraw = async (request: TopUpRequest) => {
    const ok = await confirm({
      title: t("cancelTitle"),
      description: t("cancelHint", { amount: money(request.amountMinor, currency) }),
      confirmLabel: t("cancelConfirm"),
      destructive: true,
    });
    if (ok) cancel.mutate(request._id);
  };

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center gap-4 rounded-3xl border bg-gradient-to-b from-secondary/60 to-transparent p-5 sm:p-6">
        <IconBadge icon={IconWallet} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">{t("balance")}</p>
          {wallet.isPending ? (
            <Skeleton className="mt-1 h-9 w-40" />
          ) : (
            <p className="text-3xl font-bold tracking-tight">
              {money(wallet.data?.balanceMinor ?? 0, currency)}
            </p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">{t("balanceHint")}</p>
        </div>
        <Button size="lg" onClick={() => setOpen(true)}>
          <IconPlus data-icon="inline-start" />
          {t("topUp")}
        </Button>
      </section>

      {(requests.data?.length ?? 0) > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t("requestsTitle")}</h2>
          <ul className="space-y-2">
            {requests.data!.map((request) => (
              <li key={request._id} className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
                <IconBadge icon={IconReceipt} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    <span>{money(request.approvedMinor ?? request.amountMinor, currency)}</span>
                    <Badge variant={STATUS_BADGE[request.status]}>{t(`status.${request.status}`)}</Badge>
                    {request.purpose === "SUBSCRIPTION" && <Badge variant="muted">{t("forSubscription")}</Badge>}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {pick(request.methodLabel, locale)} · {date.long(request.createdAt, "")}
                  </p>
                  {request.status === "REJECTED" && request.rejectReason && (
                    <p className="mt-1 text-sm text-destructive">{t("rejectedBecause", { reason: request.rejectReason })}</p>
                  )}
                  {request.status === "APPROVED" && request.approvedMinor !== null && request.approvedMinor !== request.amountMinor && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t("approvedDiffers", { requested: money(request.amountMinor, currency) })}
                    </p>
                  )}
                </div>
                {request.status === "AWAITING_REVIEW" && (
                  <Button size="sm" variant="outline" disabled={cancel.isPending} onClick={() => withdraw(request)}>
                    {t("cancelRequest")}
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {cancel.error && <p className="text-sm text-destructive">{cancel.error.message}</p>}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("transactionsTitle")}</h2>
        <DataTable
          columns={columns}
          data={transactions.data?.transactions ?? []}
          rowKey={(row) => row._id}
          isLoading={transactions.isPending}
          isFetching={transactions.isFetching}
          error={transactions.error}
          onRetry={() => transactions.refetch()}
          caption={t("transactionsTitle")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconReceiptOff} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("emptyBody")}</p>
              </div>
            </div>
          }
          pagination={
            transactions.data
              ? {
                  page,
                  limit: PAGE_SIZE,
                  totalItems: transactions.data.total,
                  totalPages,
                  hasPrev: page > 1,
                  hasNext: page < totalPages,
                }
              : undefined
          }
          onPageChange={setPage}
        />
      </section>

      <TopUpDialog
        open={open}
        onClose={close}
        currency={currency}
        defaultAmountMinor={linked?.amountMinor ?? 0}
        intent={linked?.intent ?? null}
        pack={linked?.pack ?? null}
        returnPath={back ?? pathname}
        onPaymentStarted={followPayment}
      />
    </div>
  );
}
