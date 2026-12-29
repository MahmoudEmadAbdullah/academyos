"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import {
  IconAlertCircle,
  IconArrowBackUp,
  IconCash,
  IconCircleCheck,
  IconHourglass,
  IconPencil,
  IconPlayerPause,
  IconPlayerPlay,
  IconShieldCheck,
  IconUserOff,
} from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { PageHeader } from "@/components/custom/page-header";
import { StatCard } from "@/components/custom/stat-card";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { toMinor, useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import {
  AFFILIATE_LIMITS,
  type AffiliateCommission,
  type AffiliateDetail,
  type AffiliatePayout,
  type AffiliateReferral,
  type AffiliateStatus,
  percentOf,
  useAffiliate,
  useReverseAffiliateCommission,
  useSetAffiliateStatus,
  useUpdateAffiliateTerms,
} from "../_hooks/use-affiliates";
import { AffiliateStatusBadge, CURRENCY, IdentityCell, PAYOUT_BADGE, REVIEW_BADGE, STATE_BADGE } from "./shared";

export function AffiliateDetailView({ id }: { id: string }) {
  const t = useTranslations("affiliates");
  const query = useAffiliate(id);

  if (query.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-1/2" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }
  if (query.error) {
    return (
      <Alert variant="destructive">
        <IconAlertCircle />
        <AlertDescription>{query.error.message}</AlertDescription>
      </Alert>
    );
  }
  return <Detail data={query.data} t={t} />;
}

function Detail({ data, t }: { data: AffiliateDetail; t: ReturnType<typeof useTranslations<"affiliates">> }) {
  const format = useFormatter();
  const money = useMoneyFormat();
  const date = useDateFormat();
  const confirm = useConfirm();
  const { can } = useAdmin();
  const reverse = useReverseAffiliateCommission();
  const [statusTarget, setStatusTarget] = useState<AffiliateStatus | null>(null);
  const [editing, setEditing] = useState(false);

  const { affiliate } = data;
  const writable = can("AFFILIATES_WRITE") && affiliate.status !== "closed";
  const codeOf = new Map(data.referrals.map((row) => [row._id, row]));

  const reverseRow = async (row: AffiliateCommission) => {
    const ok = await confirm({
      title: t("commission.reverseTitle"),
      description: row.state === "paid_out" || row.state === "reserved" ? t("commission.reverseClawback") : t("commission.reverseHint"),
      confirmLabel: t("commission.reverse"),
      destructive: true,
    });
    if (ok) reverse.mutate({ id: row._id });
  };

  const referralColumns: DataColumn<AffiliateReferral>[] = [
    { key: "referred", label: t("col.referred"), primary: true, render: (row) => <IdentityCell identity={row.referred} /> },
    { key: "code", label: t("col.code"), render: (row) => <LtrText className="font-mono">{row.code}</LtrText> },
    { key: "via", label: t("col.via"), render: (row) => t(`via.${row.via}`) },
    {
      key: "review",
      label: t("col.review"),
      render: (row) => (
        <span className="flex flex-wrap gap-1.5">
          <Badge variant={REVIEW_BADGE[row.review]}>{t(`reviewState.${row.review}`)}</Badge>
          {row.flags.map((flag) => (
            <Badge key={flag} variant="muted">
              {t(`flag.${flag}`)}
            </Badge>
          ))}
        </span>
      ),
    },
    { key: "rate", label: t("col.rate"), render: (row) => <span className="tabular-nums">{format.number(percentOf(row.rateBps))}٪</span> },
    { key: "converted", label: t("col.converted"), render: (row) => (row.convertedAt ? date.long(row.convertedAt, "") : "—") },
    { key: "date", label: t("col.joined"), render: (row) => <span className="text-muted-foreground">{date.long(row.createdAt, "")}</span> },
  ];

  const commissionColumns: DataColumn<AffiliateCommission>[] = [
    {
      key: "referred",
      label: t("col.referred"),
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{codeOf.get(row.referral)?.referred?.fullname ?? "—"}</p>
          {row.kind === "clawback" && <p className="text-xs text-muted-foreground">{t("commission.clawback")}</p>}
        </div>
      ),
    },
    {
      key: "base",
      label: t("col.base"),
      render: (row) =>
        row.kind === "earned" ? (
          <span className="tabular-nums">
            {money(row.baseMinor, CURRENCY)}
            {row.baseMinor !== row.chargeMinor && <span className="text-xs text-muted-foreground"> / {money(row.chargeMinor, CURRENCY)}</span>}
          </span>
        ) : (
          "—"
        ),
    },
    {
      key: "amount",
      label: t("col.amount"),
      render: (row) => <span className={row.amountMinor < 0 ? "font-semibold text-destructive tabular-nums" : "font-semibold tabular-nums"}>{money(row.amountMinor, CURRENCY)}</span>,
    },
    {
      key: "state",
      label: t("col.status"),
      render: (row) => (
        <div className="space-y-1">
          <Badge variant={STATE_BADGE[row.state]}>{t(`commission.state.${row.state}`)}</Badge>
          {row.reverseReason && <p className="text-xs text-muted-foreground">{t(`commission.reason.${row.reverseReason}`)}</p>}
        </div>
      ),
    },
    { key: "hold", label: t("col.holdUntil"), render: (row) => <span className="text-muted-foreground">{date.long(row.holdUntil, "")}</span> },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) =>
        can("AFFILIATES_WRITE") && row.kind === "earned" && row.state !== "reversed" ? (
          <Button size="sm" variant="outline" className="border-destructive/40 text-destructive" disabled={reverse.isPending} onClick={() => reverseRow(row)}>
            <IconArrowBackUp data-icon="inline-start" />
            {t("commission.reverse")}
          </Button>
        ) : null,
    },
  ];

  const payoutColumns: DataColumn<AffiliatePayout>[] = [
    { key: "kind", label: t("col.kind"), primary: true, render: (row) => t(`payout.kind.${row.kind}`) },
    { key: "amount", label: t("col.amount"), render: (row) => <span className="font-semibold tabular-nums">{money(row.amountMinor, CURRENCY)}</span> },
    { key: "status", label: t("col.status"), render: (row) => <Badge variant={PAYOUT_BADGE[row.status]}>{t(`payout.status.${row.status}`)}</Badge> },
    { key: "reference", label: t("field.reference"), render: (row) => (row.reference ? <LtrText numeric>{row.reference}</LtrText> : row.rejectReason ?? "—") },
    { key: "date", label: t("col.requestedAt"), render: (row) => <span className="text-muted-foreground">{date.long(row.createdAt, "")}</span> },
  ];

  const statusActions: { status: AffiliateStatus; icon: typeof IconPlayerPause; destructive?: boolean }[] =
    affiliate.status === "active"
      ? [
          { status: "suspended", icon: IconPlayerPause },
          { status: "closed", icon: IconUserOff, destructive: true },
        ]
      : affiliate.status === "suspended"
        ? [
            { status: "active", icon: IconPlayerPlay },
            { status: "closed", icon: IconUserOff, destructive: true },
          ]
        : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {affiliate.user?.fullname ?? t("unknown")}
            <AffiliateStatusBadge status={affiliate.status} />
          </span>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {affiliate.user && <LtrText numeric={!affiliate.user.email}>{affiliate.user.email ?? affiliate.user.phone ?? ""}</LtrText>}
            <span>{t("joinedOn", { date: date.long(affiliate.createdAt, "") })}</span>
            <Link href="/affiliates/list" className="text-primary hover:underline">
              {t("backToList")}
            </Link>
          </span>
        }
        actions={
          writable ? (
            <div className="flex flex-wrap gap-2">
              {statusActions.map((action) => (
                <Button
                  key={action.status}
                  variant="outline"
                  className={action.destructive ? "border-destructive/40 text-destructive" : undefined}
                  onClick={() => setStatusTarget(action.status)}
                >
                  <action.icon data-icon="inline-start" />
                  {t(`statusAction.${action.status}`)}
                </Button>
              ))}
            </div>
          ) : null
        }
      />

      {affiliate.status !== "active" && affiliate.statusReason && (
        <Alert>
          <IconAlertCircle />
          <AlertDescription>{t("statusReason", { reason: affiliate.statusReason, date: date.long(affiliate.statusAt, "") })}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("totals.available")} value={money(affiliate.totals.availableMinor, CURRENCY)} icon={IconCash} />
        <StatCard label={t("totals.pending")} value={money(affiliate.totals.pendingMinor, CURRENCY)} icon={IconHourglass} />
        <StatCard label={t("totals.onHold")} value={money(affiliate.totals.onHoldMinor, CURRENCY)} icon={IconShieldCheck} tone={affiliate.totals.onHoldMinor ? "warning" : "default"} />
        <StatCard
          label={t("totals.paidOut")}
          value={money(affiliate.totals.paidOutMinor, CURRENCY)}
          icon={IconCircleCheck}
          hint={t("totals.earned", { amount: money(affiliate.totals.earnedMinor, CURRENCY) })}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-3 rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">{t("termsCard.title")}</h2>
            {writable && (
              <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                <IconPencil data-icon="inline-start" />
                {t("termsCard.edit")}
              </Button>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground">{t("termsCard.rate")}</dt>
              <dd className="font-semibold">{format.number(percentOf(affiliate.rateBps))}٪</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t("termsCard.holdDays")}</dt>
              <dd className="font-semibold">
                {t("days", { count: data.effectiveHoldDays })}
                {affiliate.holdDays === null && <span className="text-xs font-normal text-muted-foreground"> · {t("termsCard.program")}</span>}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t("termsCard.minPayout")}</dt>
              <dd className="font-semibold">
                {money(data.effectiveMinPayoutMinor, CURRENCY)}
                {affiliate.minPayoutMinor === null && <span className="text-xs font-normal text-muted-foreground"> · {t("termsCard.program")}</span>}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t("termsCard.signups")}</dt>
              <dd className="font-semibold">
                {format.number(affiliate.signups)} / {format.number(affiliate.converted)}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-muted-foreground">{t("termsCard.note")}</p>
        </section>

        <section className="space-y-3 rounded-2xl border bg-card p-5">
          <h2 className="font-semibold">{t("codesTitle")}</h2>
          <ul className="flex flex-wrap gap-2">
            {data.codes.map((code) => (
              <li key={code._id}>
                <Badge variant={code.active ? "default" : "muted"} className="gap-1.5">
                  <LtrText className="font-mono">{code.code}</LtrText>
                  {code.label && <span className="opacity-70">· {code.label}</span>}
                  {!code.active && <span className="opacity-70">· {t("codeInactive")}</span>}
                </Badge>
              </li>
            ))}
            {!data.codes.length && <li className="text-sm text-muted-foreground">—</li>}
          </ul>
        </section>
      </div>

      {reverse.error && <p className="text-sm text-destructive">{reverse.error.message}</p>}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("referralsTitle")}</h2>
        <DataTable columns={referralColumns} data={data.referrals} rowKey={(row) => row._id} caption={t("referralsTitle")} emptyState={<Empty text={t("emptyReferrals")} />} />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("commissionsTitle")}</h2>
        <DataTable columns={commissionColumns} data={data.commissions} rowKey={(row) => row._id} caption={t("commissionsTitle")} emptyState={<Empty text={t("emptyCommissions")} />} />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("payoutsTitle")}</h2>
        <DataTable columns={payoutColumns} data={data.payouts} rowKey={(row) => row._id} caption={t("payoutsTitle")} emptyState={<Empty text={t("emptyPayouts")} />} />
      </section>

      <StatusDialog affiliateId={affiliate._id} target={statusTarget} onClose={() => setStatusTarget(null)} />
      <TermsDialog data={data} open={editing} onClose={() => setEditing(false)} />
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-10 text-center text-sm text-muted-foreground">{text}</p>;
}

function StatusDialog({ affiliateId, target, onClose }: { affiliateId: string; target: AffiliateStatus | null; onClose: () => void }) {
  const t = useTranslations("affiliates");
  const setStatus = useSetAffiliateStatus();
  const [reason, setReason] = useState("");
  const [forfeit, setForfeit] = useState(false);

  const close = () => {
    setReason("");
    setForfeit(false);
    setStatus.reset();
    onClose();
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-md">
        {target && (
          <div className="space-y-5">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">{t(`statusAction.${target}`)}</DialogTitle>
              <DialogDescription>{t(`statusHint.${target}`)}</DialogDescription>
            </DialogHeader>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="status-reason">{t("reason")}</FieldLabel>
                <Textarea id="status-reason" rows={3} maxLength={AFFILIATE_LIMITS.reasonMax} value={reason} onChange={(event) => setReason(event.target.value)} />
                <FieldDescription>{t("reasonHint")}</FieldDescription>
              </Field>
              {target === "closed" && (
                <label className="flex items-start gap-3 text-sm">
                  <Checkbox checked={forfeit} onCheckedChange={(value) => setForfeit(Boolean(value))} className="mt-0.5" />
                  <span>{t("forfeit")}</span>
                </label>
              )}
            </FieldGroup>
            {setStatus.error && (
              <Alert variant="destructive">
                <IconAlertCircle />
                <AlertDescription>{setStatus.error.message}</AlertDescription>
              </Alert>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={close}>
                {t("cancel")}
              </Button>
              <Button
                variant={target === "closed" ? "destructive" : "default"}
                disabled={reason.trim().length < AFFILIATE_LIMITS.reasonMin || setStatus.isPending}
                onClick={() =>
                  setStatus.mutate({ input: { id: affiliateId, status: target, reason: reason.trim(), ...(target === "closed" ? { forfeit } : {}) } }, { onSuccess: close })
                }
              >
                {setStatus.isPending && <Spinner />}
                {t("confirm")}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function TermsDialog({ data, open, onClose }: { data: AffiliateDetail; open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-md">{open && <TermsForm key={String(open)} data={data} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function TermsForm({ data, onClose }: { data: AffiliateDetail; onClose: () => void }) {
  const t = useTranslations("affiliates");
  const update = useUpdateAffiliateTerms();
  const { affiliate } = data;
  const [rate, setRate] = useState(String(affiliate.rateBps / 100));
  const [holdDays, setHoldDays] = useState(affiliate.holdDays === null ? "" : String(affiliate.holdDays));
  const [minPayout, setMinPayout] = useState(affiliate.minPayoutMinor === null ? "" : String(affiliate.minPayoutMinor / 100));

  const rateBps = Math.round(Number(rate) * 100);
  const hold = holdDays.trim() === "" ? null : Number(holdDays);
  const min = minPayout.trim() === "" ? null : toMinor(minPayout);
  const valid =
    Number.isFinite(rateBps) && rateBps >= 0 && rateBps <= AFFILIATE_LIMITS.rateBpsMax &&
    (hold === null || (Number.isInteger(hold) && hold >= 0 && hold <= AFFILIATE_LIMITS.holdDaysMax)) &&
    (minPayout.trim() === "" || (min !== null && min >= 100));

  return (
    <div className="space-y-5">
      <DialogHeader>
        <DialogTitle className="text-lg font-semibold">{t("termsCard.editTitle")}</DialogTitle>
        <DialogDescription>{t("termsCard.note")}</DialogDescription>
      </DialogHeader>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="terms-rate">{t("termsCard.rate")}</FieldLabel>
          <Input id="terms-rate" dir="ltr" inputMode="decimal" value={rate} onChange={(event) => setRate(event.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="terms-hold">{t("termsCard.holdDays")}</FieldLabel>
          <Input id="terms-hold" dir="ltr" inputMode="numeric" placeholder={String(data.effectiveHoldDays)} value={holdDays} onChange={(event) => setHoldDays(event.target.value)} />
          <FieldDescription>{t("termsCard.emptyMeansProgram")}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="terms-min">{t("termsCard.minPayout")}</FieldLabel>
          <Input id="terms-min" dir="ltr" inputMode="decimal" placeholder={String(data.effectiveMinPayoutMinor / 100)} value={minPayout} onChange={(event) => setMinPayout(event.target.value)} />
          <FieldDescription>{t("termsCard.emptyMeansProgram")}</FieldDescription>
        </Field>
      </FieldGroup>
      {update.error && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{update.error.message}</AlertDescription>
        </Alert>
      )}
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button
          disabled={!valid || update.isPending}
          onClick={() => update.mutate({ input: { id: affiliate._id, rateBps, holdDays: hold, minPayoutMinor: min } }, { onSuccess: onClose })}
        >
          {update.isPending && <Spinner />}
          {t("save")}
        </Button>
      </DialogFooter>
    </div>
  );
}
