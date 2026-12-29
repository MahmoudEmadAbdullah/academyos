"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  IconAlertCircle,
  IconCash,
  IconCircleCheck,
  IconFileText,
  IconHourglass,
  IconShieldCheck,
  IconWallet,
} from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { type AffiliateDashboard, percentOf, useAffiliateActions, useMyAffiliate } from "../_hooks/use-affiliate";
import { CodesSection } from "./codes-section";
import { JoinPanel } from "./join-panel";
import { PayoutDialog } from "./payout-dialog";
import { RecordsSection } from "./records-section";
import { TermsDialog } from "./terms-dialog";

export const CURRENCY = "EGP";

export function AffiliateView() {
  const t = useTranslations("affiliate");
  const query = useMyAffiliate();

  if (query.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full rounded-3xl" />
        <Skeleton className="h-56 w-full rounded-3xl" />
      </div>
    );
  }

  if (query.error) {
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <IconBadge icon={IconAlertCircle} size="lg" />
        <div className="space-y-1">
          <p className="font-medium">{t("loadFailed")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{query.error.message}</p>
        </div>
        <Button variant="outline" onClick={() => query.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const data = query.data;
  if (!data.affiliate) return <JoinPanel program={data.program} />;
  return <MemberView data={data} />;
}

function MemberView({ data }: { data: AffiliateDashboard }) {
  const t = useTranslations("affiliate");
  const money = useMoneyFormat();
  const date = useDateFormat();
  const confirm = useConfirm();
  const { join, cancelPayout } = useAffiliateActions();
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const affiliate = data.affiliate!;
  const totals = data.totals!;
  const active = affiliate.status === "active";
  const writable = active && !affiliate.termsOutdated;
  const open = data.openPayout;

  const withdrawOpen = async () => {
    if (!open) return;
    const ok = await confirm({
      title: t("payout.cancelTitle"),
      description: t("payout.cancelHint", { amount: money(open.amountMinor, CURRENCY) }),
      confirmLabel: t("payout.cancelConfirm"),
      destructive: true,
    });
    if (ok) cancelPayout.mutate(open._id);
  };

  const stats = [
    { key: "pending", icon: IconHourglass, value: totals.pendingMinor, hint: t("stats.pendingHint", { days: affiliate.holdDays }) },
    { key: "onHold", icon: IconShieldCheck, value: totals.onHoldMinor, hint: t("stats.onHoldHint") },
    { key: "paidOut", icon: IconCircleCheck, value: totals.paidOutMinor, hint: t("stats.paidOutHint") },
  ] as const;

  return (
    <div className="space-y-8">
      {affiliate.status !== "active" && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{t(`statusNotice.${affiliate.status}`)}</AlertDescription>
        </Alert>
      )}

      {affiliate.termsOutdated && active && (
        <Alert>
          <IconFileText />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{t("termsUpdated")}</span>
            <Button size="sm" onClick={() => setTermsOpen(true)}>
              {t("reviewTerms")}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <section className="space-y-4 rounded-3xl border bg-gradient-to-b from-secondary/60 to-transparent p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <IconBadge icon={IconWallet} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground">{t("available")}</p>
            <p className="text-3xl font-bold tracking-tight">{money(totals.availableMinor, CURRENCY)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("earnedTotal", { amount: money(totals.earnedMinor, CURRENCY), rate: percentOf(affiliate.rateBps) })}
            </p>
          </div>
          <Button size="lg" disabled={!writable || Boolean(open) || totals.availableMinor <= 0} onClick={() => setPayoutOpen(true)}>
            <IconCash data-icon="inline-start" />
            {t("withdraw")}
          </Button>
        </div>

        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.key} className="flex items-start gap-3 rounded-2xl border bg-card p-4">
              <IconBadge icon={stat.icon} size="md" />
              <div className="min-w-0">
                <dt className="text-sm text-muted-foreground">{t(`stats.${stat.key}`)}</dt>
                <dd className="text-lg font-semibold">{money(stat.value, CURRENCY)}</dd>
                <p className="text-xs text-muted-foreground">{stat.hint}</p>
              </div>
            </div>
          ))}
        </dl>

        {open && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
            <IconBadge icon={IconHourglass} size="md" />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                <span>{t("payout.openTitle", { amount: money(open.amountMinor, CURRENCY) })}</span>
                <Badge variant="warning">{t("payout.status.requested")}</Badge>
              </p>
              <p className="text-xs text-muted-foreground">
                {open.target ? t(`payout.method.${open.target.method}`) : ""}
                {open.target ? t("sep") : ""}
                {date.long(open.createdAt, "")}
              </p>
            </div>
            <Button size="sm" variant="outline" disabled={cancelPayout.isPending} onClick={withdrawOpen}>
              {t("payout.cancel")}
            </Button>
          </div>
        )}
        {cancelPayout.error && <p className="text-sm text-destructive">{cancelPayout.error.message}</p>}
      </section>

      <CodesSection codes={data.codes} writable={writable} />

      <RecordsSection />

      <PayoutDialog
        open={payoutOpen}
        onClose={() => setPayoutOpen(false)}
        availableMinor={totals.availableMinor}
        minPayoutMinor={affiliate.minPayoutMinor}
        lastTarget={data.lastPayoutTarget}
      />

      <TermsDialog
        open={termsOpen}
        onClose={() => setTermsOpen(false)}
        accept={{
          pending: join.isPending,
          error: join.error?.message ?? null,
          onAccept: () => join.mutate(undefined, { onSuccess: () => setTermsOpen(false) }),
        }}
      />
    </div>
  );
}
