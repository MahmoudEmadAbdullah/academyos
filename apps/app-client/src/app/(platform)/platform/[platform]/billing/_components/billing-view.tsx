"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle } from "@easy-edu/icons";

import { WALLET_PATH } from "@/components/features/billing/billing-gate";
import { BuyPackDialog } from "@/components/features/billing/buy-pack-dialog";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { type BillingPeriod, type Entitlement, planLabel } from "@/hooks/billing/billing.types";
import {
  useBillingPlans,
  usePlatformEntitlements,
  usePlatformSubscription,
  useSubscriptionActions,
  useWallet,
} from "@/hooks/billing/use-billing";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { platformHref } from "@/lib/utils/platform-path";

import { AtlasCreditsSection } from "./atlas-credits-section";
import { AllPlansInclude, BillingFaq } from "./billing-extras";
import { PlanCards } from "./plan-cards";
import { PlanCompare } from "./plan-compare";
import { SalesContactCard } from "./sales-contact-card";
import { SubscribeDialog } from "./subscribe-dialog";
import { SubscriptionHero } from "./subscription-hero";
import { UsageList } from "./usage-list";

export function BillingView() {
  const t = useTranslations("billing");
  const money = useMoneyFormat();
  const { platform } = usePlatform();
  const walletHref = platformHref(platform.subdomain, WALLET_PATH);
  const current = usePlatformSubscription();
  const entitlements = usePlatformEntitlements();
  const plans = useBillingPlans();
  const wallet = useWallet();
  const { setAutoRenew } = useSubscriptionActions();
  const [choice, setChoice] = useState<{ plan: string; period: BillingPeriod } | null>(null);

  const [pack, setPack] = useState<Entitlement | null>(null);
  const plansRef = useRef<HTMLElement>(null);

  if (current.isPending || plans.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-56 rounded-3xl" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    );
  }
  if (current.isError || plans.isError) {
    return (
      <Alert variant="destructive">
        <IconAlertCircle />
        <AlertDescription>{(current.error ?? plans.error)?.message}</AlertDescription>
      </Alert>
    );
  }

  const subscription = current.data;
  const rows = entitlements.data?.entitlements ?? null;
  const currency = wallet.data?.currency ?? "EGP";
  const paid = subscription.state === "ACTIVE" && subscription.period;
  const nextPlan = plans.data.find((plan) => plan.key === subscription.nextPlanKey);
  const counts = rows
    ? { open: rows.filter((row) => (row.kind === "FEATURE" ? row.enabled : Boolean(row.limit))).length, total: rows.length }
    : null;

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <SubscriptionHero
          subscription={subscription}
          counts={counts}
          balance={wallet.data ? money(wallet.data.balanceMinor, currency) : "—"}
          walletHref={walletHref}
          autoRenewPending={setAutoRenew.isPending}
          onAutoRenew={(enabled) => setAutoRenew.mutate(enabled)}
          onChoose={() => plansRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
        />
        {nextPlan && subscription.nextPlanPeriod && (
          <p className="px-1 text-sm text-muted-foreground">
            {t("nextPlan", { plan: planLabel(nextPlan.name), period: t(`period.${subscription.nextPlanPeriod}`) })}
          </p>
        )}
        {paid && subscription.isOwner && (
          <p className="px-1 text-xs text-muted-foreground">
            {subscription.autoRenew
              ? t("autoRenewOn", { amount: money(subscription.priceMinor ?? 0, currency) })
              : t("autoRenewOff")}
          </p>
        )}
        {setAutoRenew.error && <p className="px-1 text-sm text-destructive">{setAutoRenew.error.message}</p>}
      </div>

      {!subscription.isOwner && (
        <Alert>
          <IconAlertCircle />
          <AlertDescription>{t("ownerOnly")}</AlertDescription>
        </Alert>
      )}

      <section ref={plansRef} className="scroll-mt-24">
        <PlanCards
          plans={plans.data}
          currency={currency}
          currentKey={subscription.active && subscription.state === "ACTIVE" ? subscription.planKey : null}
          currentPeriod={subscription.period}
          canPay={subscription.isOwner}
          onChoose={(plan, period) => setChoice({ plan, period })}
        />
      </section>

      <AllPlansInclude />
      <PlanCompare plans={plans.data} />
      <SalesContactCard />

      {rows && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t("usageTitle")}</h2>
          <UsageList entitlements={rows} onBuy={subscription.isOwner && subscription.active ? setPack : undefined} />
        </section>
      )}

      <BillingFaq />

      <AtlasCreditsSection canBuy={subscription.isOwner && subscription.active} walletHref={walletHref} />

      <BuyPackDialog
        entitlement={pack?.key ?? null}
        label={pack?.label ?? null}
        walletHref={walletHref}
        onClose={() => setPack(null)}
      />

      <SubscribeDialog
        choice={choice}
        plan={plans.data.find((plan) => plan.key === choice?.plan) ?? null}
        currency={currency}
        onClose={() => setChoice(null)}
      />
    </div>
  );
}
