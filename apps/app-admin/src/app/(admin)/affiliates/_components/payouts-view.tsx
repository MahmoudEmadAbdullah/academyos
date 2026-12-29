"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertCircle, IconBan, IconCashOff, IconCircleCheck, IconCircleX, IconClockHour4, IconEye } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { StatCard } from "@/components/custom/stat-card";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import {
  AFFILIATE_LIMITS,
  PAYOUT_STATUSES,
  type AffiliatePayout,
  type PayoutStatus,
  useAffiliatePayouts,
  useMarkAffiliatePayoutPaid,
  useRejectAffiliatePayout,
} from "../_hooks/use-affiliates";
import { CURRENCY, FilterChips, IdentityCell, PAYOUT_BADGE, pagerOf } from "./shared";

export function PayoutsView() {
  const t = useTranslations("affiliates");
  const format = useFormatter();
  const money = useMoneyFormat();
  const date = useDateFormat();
  const { can } = useAdmin();
  const [status, setStatus] = useState<PayoutStatus | null>("requested");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AffiliatePayout | null>(null);
  const list = useAffiliatePayouts(status, page);
  const counts = list.data?.counts;
  const count = (key: PayoutStatus) => format.number(counts?.[key] ?? 0);

  const columns: DataColumn<AffiliatePayout>[] = [
    { key: "user", label: t("col.affiliate"), primary: true, render: (row) => <IdentityCell identity={row.user} /> },
    { key: "amount", label: t("col.amount"), render: (row) => <span className="font-semibold tabular-nums">{money(row.amountMinor, CURRENCY)}</span> },
    {
      key: "target",
      label: t("col.target"),
      render: (row) =>
        row.target ? (
          <div className="min-w-0">
            <p className="truncate">{t(`payout.method.${row.target.method}`)} · {row.target.holderName}</p>
            <p className="text-xs text-muted-foreground">
              <LtrText numeric>{row.target.phone}</LtrText>
            </p>
          </div>
        ) : (
          <Badge variant="muted">{t("payout.kind.wallet_credit")}</Badge>
        ),
    },
    { key: "date", label: t("col.requestedAt"), render: (row) => <span className="text-muted-foreground">{date.long(row.createdAt, "")}</span> },
    {
      key: "status",
      label: t("col.status"),
      render: (row) => (
        <Badge variant={PAYOUT_BADGE[row.status]}>
          <BadgeDot />
          {t(`payout.status.${row.status}`)}
        </Badge>
      ),
    },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) => (
        <Button size="sm" variant={row.status === "requested" ? "default" : "outline"} onClick={() => setOpen(row)}>
          <IconEye data-icon="inline-start" />
          {row.status === "requested" && can("AFFILIATES_PAYOUTS") ? t("payout.review") : t("details")}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("payout.status.requested")} value={count("requested")} icon={IconClockHour4} tone="warning" loading={list.isPending} />
        <StatCard label={t("payout.status.paid")} value={count("paid")} icon={IconCircleCheck} loading={list.isPending} />
        <StatCard label={t("payout.status.rejected")} value={count("rejected")} icon={IconCircleX} loading={list.isPending} />
        <StatCard label={t("payout.status.cancelled")} value={count("cancelled")} icon={IconBan} loading={list.isPending} />
      </div>

      <ListCard
        toolbar={
          <FilterChips
            options={[...PAYOUT_STATUSES, null]}
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
            label={t("filterLabel")}
            labelOf={(value) => (value ? t(`payout.status.${value}`) : t("all"))}
            countOf={(value) => (counts && value ? counts[value] : undefined)}
          />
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
          caption={t("payoutsTitle")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconCashOff} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{status === "requested" ? t("payout.emptyPending") : t("payout.empty")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("payout.emptyHint")}</p>
              </div>
            </div>
          }
          pagination={pagerOf(list.data?.pagination)}
          onPageChange={setPage}
        />
      </ListCard>

      <Dialog open={Boolean(open)} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent className="max-h-[92svh] max-w-lg overflow-y-auto">
          {open && <SettleBody key={open._id} payout={open} onClose={() => setOpen(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SettleBody({ payout, onClose }: { payout: AffiliatePayout; onClose: () => void }) {
  const t = useTranslations("affiliates");
  const money = useMoneyFormat();
  const date = useDateFormat();
  const { can } = useAdmin();
  const markPaid = useMarkAffiliatePayoutPaid();
  const reject = useRejectAffiliatePayout();
  const [reference, setReference] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  const canDecide = payout.status === "requested" && payout.kind === "cash" && can("AFFILIATES_PAYOUTS");
  const error = markPaid.error ?? reject.error;
  const done = markPaid.data ?? reject.data;

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <IconCircleCheck className="size-9 text-success" aria-hidden="true" />
        <DialogTitle className="text-lg font-semibold">{done.message}</DialogTitle>
        <Button className="mt-2" onClick={onClose}>
          {t("close")}
        </Button>
      </div>
    );
  }

  const rows: [string, React.ReactNode][] = [
    [t("field.affiliate"), payout.user?.fullname ?? "—"],
    [t("field.amount"), <span key="a" className="font-semibold tabular-nums">{money(payout.amountMinor, CURRENCY)}</span>],
    [t("field.kind"), t(`payout.kind.${payout.kind}`)],
    ...(payout.target
      ? ([
          [t("field.method"), t(`payout.method.${payout.target.method}`)],
          [t("field.holder"), payout.target.holderName],
          [
            t("field.phone"),
            <span key="p" className="inline-flex items-center gap-1">
              <LtrText numeric>{payout.target.phone}</LtrText>
              <CopyButton value={payout.target.phone} />
            </span>,
          ],
        ] as [string, React.ReactNode][])
      : []),
    [t("field.requestedAt"), date.long(payout.createdAt, "—")],
    ...(payout.reference ? ([[t("field.reference"), <LtrText key="r" numeric>{payout.reference}</LtrText>]] as [string, React.ReactNode][]) : []),
    ...(payout.rejectReason ? ([[t("field.rejectReason"), payout.rejectReason]] as [string, React.ReactNode][]) : []),
    ...(payout.handledBy ? ([[t("field.handledBy"), payout.handledBy.fullname]] as [string, React.ReactNode][]) : []),
  ];

  return (
    <div className="space-y-5">
      <DialogHeader className="gap-1">
        <DialogTitle className="flex flex-wrap items-center gap-2 text-lg font-semibold">
          {t("payout.reviewTitle")}
          <Badge variant={PAYOUT_BADGE[payout.status]}>{t(`payout.status.${payout.status}`)}</Badge>
        </DialogTitle>
        <DialogDescription>{canDecide ? t("payout.reviewHint") : t("payout.detailsHint")}</DialogDescription>
      </DialogHeader>

      <dl className="divide-y rounded-2xl border">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-end">{value}</dd>
          </div>
        ))}
      </dl>

      <Button variant="link" className="h-auto p-0" nativeButton={false} render={<Link href={`/affiliates/${payout.affiliate}`} />}>
        {t("payout.openAffiliate")}
      </Button>

      {canDecide &&
        (rejecting ? (
          <Field>
            <FieldLabel htmlFor="payout-reason">{t("payout.rejectReason")}</FieldLabel>
            <Textarea id="payout-reason" rows={3} maxLength={AFFILIATE_LIMITS.reasonMax} value={reason} onChange={(event) => setReason(event.target.value)} />
            <FieldDescription>{t("payout.rejectHint")}</FieldDescription>
          </Field>
        ) : (
          <Field>
            <FieldLabel htmlFor="payout-reference">{t("payout.reference")}</FieldLabel>
            <Input id="payout-reference" dir="ltr" maxLength={AFFILIATE_LIMITS.referenceMax} value={reference} onChange={(event) => setReference(event.target.value)} />
            <FieldDescription>{t("payout.referenceHint")}</FieldDescription>
          </Field>
        ))}

      {error && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      <DialogFooter>
        {canDecide && !rejecting && (
          <>
            <Button variant="outline" className="text-destructive" onClick={() => setRejecting(true)}>
              {t("payout.reject")}
            </Button>
            <Button disabled={!reference.trim() || markPaid.isPending} onClick={() => markPaid.mutate({ id: payout._id, reference: reference.trim() })}>
              {markPaid.isPending && <Spinner />}
              {t("payout.markPaid", { amount: money(payout.amountMinor, CURRENCY) })}
            </Button>
          </>
        )}
        {canDecide && rejecting && (
          <>
            <Button variant="outline" onClick={() => setRejecting(false)}>
              {t("back")}
            </Button>
            <Button
              variant="destructive"
              disabled={reason.trim().length < AFFILIATE_LIMITS.reasonMin || reject.isPending}
              onClick={() => reject.mutate({ id: payout._id, reason: reason.trim() })}
            >
              {reject.isPending && <Spinner />}
              {t("payout.confirmReject")}
            </Button>
          </>
        )}
        {!canDecide && <Button onClick={onClose}>{t("close")}</Button>}
      </DialogFooter>
    </div>
  );
}
