"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconArrowUpRight, IconCheck, IconClockHour4, IconLock, IconShieldCheck, IconSparkles } from "@easy-edu/icons";
import { cn } from "cn";

import { IconBadge } from "@/components/custom/icon-badge";
import { BuyPackDialog } from "@/components/features/billing/buy-pack-dialog";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { daysUntil, planLabel } from "@/hooks/billing/billing.types";
import { usePlatformEntitlements, usePlatformSubscription } from "@/hooks/billing/use-billing";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { BILLING_ERROR_EVENT } from "@/lib/apis/graphql-client";
import { platformHref } from "@/lib/utils/platform-path";

export const BILLING_PATH = "/billing";
export const WALLET_PATH = "/wallet";

type Refusal = {
  code: "FEATURE_NOT_AVAILABLE" | "LIMIT_REACHED" | "QUOTA_EXHAUSTED" | "SUBSCRIPTION_REQUIRED";
  message: string;
  details: { entitlement?: string; limit?: number; used?: number; resetsAt?: string; purchasable?: boolean };
};

const WARN_DAYS = 3;

export function BillingGate({ children }: { children: React.ReactNode }) {
  const t = useTranslations("billing");
  const pathname = usePathname();
  const { platform } = usePlatform();
  const subscription = usePlatformSubscription();
  const date = useDateFormat();
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const [pack, setPack] = useState<string | null>(null);
  const entitlements = usePlatformEntitlements(Boolean(pack));

  const billingHref = platformHref(platform.subdomain, BILLING_PATH);
  const onBillingPage = pathname.endsWith(BILLING_PATH) || pathname.endsWith(WALLET_PATH);

  useEffect(() => {
    const onRefused = (event: Event) => {
      const detail = (event as CustomEvent<Refusal>).detail;
      if (detail.code === "SUBSCRIPTION_REQUIRED") void subscription.refetch();
      else setRefusal(detail);
    };
    window.addEventListener(BILLING_ERROR_EVENT, onRefused);
    return () => window.removeEventListener(BILLING_ERROR_EVENT, onRefused);
  }, [subscription]);

  const current = subscription.data;
  const canBuy =
    refusal?.code === "QUOTA_EXHAUSTED" && refusal.details.purchasable === true && current?.isOwner === true && current.active;
  const locked = Boolean(current && !current.active) && !onBillingPage;
  const daysLeft = daysUntil(current?.endsAt ?? null);
  const showBanner =
    current?.active &&
    !onBillingPage &&
    (current.state === "TRIALING" || (current.state === "ACTIVE" && !current.autoRenew && daysLeft <= WARN_DAYS));

  return (
    <>
      {showBanner && current && (
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-primary/25 bg-secondary/50 px-4 py-2.5 text-sm">
          <IconClockHour4 className="size-6 shrink-0 text-primary" aria-hidden="true" />
          <p className="min-w-0 flex-1">
            {current.state === "TRIALING" ? t("banner.trial", { days: daysLeft }) : t("banner.ending", { days: daysLeft })}
          </p>
          {current.isOwner && (
            <Button size="sm" nativeButton={false} render={<Link href={billingHref} />}>
              {current.state === "TRIALING" ? t("choosePlan") : t("renew")}
            </Button>
          )}
        </div>
      )}

      <div
        inert={locked || undefined}
        aria-hidden={locked || undefined}
        className={cn(locked && "pointer-events-none max-h-[calc(100svh-9rem)] overflow-hidden blur-[6px] select-none")}
      >
        {children}
      </div>

      {locked && current && (
        <div className="pointer-events-none fixed inset-0 z-30 grid place-items-center p-4">
          <section
            role="alertdialog"
            aria-labelledby="billing-lock-title"
            className="pointer-events-auto w-full max-w-lg rounded-3xl border bg-card p-6 text-center shadow-2xl sm:p-8"
          >
            <IconBadge icon={IconLock} size="lg" className="mx-auto" />
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--coral-100)] px-3 py-1 text-xs font-medium text-[var(--coral-700)]">
              <IconShieldCheck className="size-3.5" aria-hidden="true" />
              {t("lock.badge")}
            </span>
            <h2 id="billing-lock-title" className="mt-3 text-2xl font-bold tracking-tight">
              {t("lock.title")}
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{t("lock.body")}</p>

            <dl className="mt-5 grid grid-cols-2 gap-3 text-start">
              <div className="rounded-2xl bg-muted/60 p-3">
                <dt className="text-xs text-muted-foreground">{t("lock.previousPlan")}</dt>
                <dd className="mt-0.5 truncate font-semibold">{planLabel(current.planName) || "—"}</dd>
              </div>
              <div className="rounded-2xl bg-muted/60 p-3">
                <dt className="text-xs text-muted-foreground">{t("lock.endedOn")}</dt>
                <dd className="mt-0.5 font-semibold">{date.long(current.endsAt, "—")}</dd>
              </div>
            </dl>

            <div className="mt-5 text-start">
              <p className="text-xs font-medium text-muted-foreground">{t("lock.regainTitle")}</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                {(["manage", "sell", "insights"] as const).map((key) => (
                  <li key={key} className="flex items-center gap-2">
                    <IconCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    {t(`lock.regain.${key}`)}
                  </li>
                ))}
              </ul>
            </div>

            {current.isOwner ? (
              <Button size="lg" className="mt-6 h-12 w-full text-base" nativeButton={false} render={<Link href={billingHref} />}>
                {t("lock.cta")}
                <IconArrowUpRight data-icon="inline-end" />
              </Button>
            ) : (
              <p className="mt-6 rounded-2xl bg-muted/60 p-3 text-sm text-muted-foreground">{t("lock.notOwner")}</p>
            )}

            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <IconShieldCheck className="size-4 text-success" aria-hidden="true" />
              {t("lock.safe")}
            </p>
          </section>
        </div>
      )}

      <Dialog open={Boolean(refusal)} onOpenChange={(open) => !open && setRefusal(null)}>
        <DialogContent>
          <DialogHeader className="gap-3">
            <IconBadge icon={IconSparkles} size="md" />
            <div className="space-y-1">
              <DialogTitle className="text-lg font-semibold">
                {refusal ? t(`upgrade.title.${refusal.code as Exclude<Refusal["code"], "SUBSCRIPTION_REQUIRED">}`) : ""}
              </DialogTitle>
              <DialogDescription>{refusal?.message}</DialogDescription>
            </div>
          </DialogHeader>
          {refusal?.code === "QUOTA_EXHAUSTED" && refusal.details.resetsAt && (
            <p className="rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">
              {t("upgrade.resetsAt", { date: date.long(refusal.details.resetsAt, "") })}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefusal(null)}>
              {t("upgrade.later")}
            </Button>
            {current?.isOwner !== false && (
              <Button
                variant={canBuy ? "outline" : "default"}
                nativeButton={false}
                render={<Link href={billingHref} onClick={() => setRefusal(null)} />}
              >
                {t("upgrade.cta")}
              </Button>
            )}
            {canBuy && (
              <Button
                onClick={() => {
                  setPack(refusal?.details.entitlement ?? null);
                  setRefusal(null);
                }}
              >
                {t("packs.cta")}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BuyPackDialog
        entitlement={pack}
        label={entitlements.data?.entitlements.find((row) => row.key === pack)?.label ?? null}
        walletHref={platformHref(platform.subdomain, WALLET_PATH)}
        onClose={() => setPack(null)}
      />
    </>
  );
}
