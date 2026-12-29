"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconCrown, IconRefresh, IconWallet } from "@easy-edu/icons";
import { cn } from "cn";

import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { type PlatformSubscription, daysUntil, planLabel } from "@/hooks/billing/billing.types";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";

const WARN_DAYS = 3;

export function SubscriptionHero({
  subscription,
  counts,
  balance,
  walletHref,
  autoRenewPending,
  onAutoRenew,
  onChoose,
}: {
  subscription: PlatformSubscription;
  counts: { open: number; total: number } | null;
  balance: string;
  walletHref: string;
  autoRenewPending: boolean;
  onAutoRenew: (enabled: boolean) => void;
  onChoose: () => void;
}) {
  const t = useTranslations("billing");
  const date = useDateFormat();

  const { state, expired } = subscription;
  const legacy = state === "LEGACY";
  const name = planLabel(subscription.planName);
  const daysLeft = daysUntil(subscription.endsAt);
  const paid = state === "ACTIVE" && Boolean(subscription.period);

  const start = subscription.startsAt ? new Date(subscription.startsAt).getTime() : null;
  const end = subscription.endsAt ? new Date(subscription.endsAt).getTime() : null;
  const totalDays = start && end && end > start ? (end - start) / 86_400_000 : 0;
  const elapsed = expired || !totalDays ? 100 : Math.min(100, Math.max(2, Math.round((1 - daysLeft / totalDays) * 100)));

  return (
    <section className="billing-hero rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-1 basis-60 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <IconCrown className="size-5 text-[var(--coral-700)] dark:text-[var(--coral-300)]" aria-hidden="true" />
            {!legacy && name && (
              <span className="rounded-full bg-[var(--coral-500)]/15 px-2.5 py-1 text-[var(--coral-700)] dark:bg-[var(--coral-500)]/20 dark:text-[var(--coral-300)]">
                {name}
              </span>
            )}
            {subscription.period && (
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-primary dark:bg-white/10 dark:text-white/80">{t(`period.${subscription.period}`)}</span>
            )}
            <span
              className={cn(
                "rounded-full px-2.5 py-1",
                expired
                  ? "bg-destructive/10 text-destructive dark:bg-white dark:text-[var(--coral-700)]"
                  : "bg-success/10 text-success dark:bg-emerald-400/15 dark:text-emerald-300",
              )}
            >
              {t(expired ? "status.expired" : "status.active")}
            </span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {legacy ? t("hero.legacyTitle") : name ? t("hero.title", { plan: name }) : t("hero.noPlanTitle")}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground dark:text-white/70">
            {legacy ? t("legacyHint") : counts ? t("hero.opens", counts) : " "}
          </p>
        </div>

        {counts && (
          <div className="shrink-0 text-end">
            <p className="font-bold tabular-nums">
              <span className="text-4xl">{counts.open}</span>
              <span className="text-xl text-muted-foreground/70 dark:text-white/50"> / {counts.total}</span>
            </p>
            <p className="text-xs text-muted-foreground dark:text-white/60">{t("hero.features")}</p>
          </div>
        )}
      </div>

      {!legacy && end && (
        <div className="mt-6 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="font-semibold">{expired ? t("hero.ended") : t("hero.remaining", { days: daysLeft })}</span>
            <span className="text-xs text-muted-foreground tabular-nums dark:text-white/60">
              {date.long(subscription.startsAt, "—")} · {date.long(subscription.endsAt, "—")}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-primary/10 dark:bg-white/15" role="presentation">
            <div
              className={cn(
                "h-full rounded-full transition-[width]",
                expired ? "bg-red-500" : daysLeft <= WARN_DAYS ? "bg-[var(--coral-500)]" : "bg-primary dark:bg-[var(--blue-400)]",
              )}
              style={{ width: `${elapsed}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {subscription.isOwner && !legacy && (
          <button
            type="button"
            onClick={onChoose}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 dark:bg-white dark:text-[var(--blue-900)] dark:hover:bg-white/90"
          >
            {expired ? t("renew") : paid ? t("hero.upgrade") : t("choosePlan")}
          </button>
        )}
        <Link
          href={walletHref}
          className="flex items-center gap-2 rounded-xl border border-white/70 bg-white/55 px-4 py-2.5 text-sm transition-colors hover:bg-white/85 dark:border-transparent dark:bg-white/10 dark:hover:bg-white/15"
        >
          <IconWallet className="size-4 text-icon dark:text-white/70" aria-hidden="true" />
          <span className="text-muted-foreground dark:text-white/70">{t("walletBalance")}</span>
          <span className="font-semibold tabular-nums">{balance}</span>
        </Link>
        {paid && subscription.isOwner && (
          <label className="ms-auto flex items-center gap-2 text-sm text-muted-foreground dark:text-white/80">
            <IconRefresh className="size-4" aria-hidden="true" />
            {t("autoRenew")}
            <Switch checked={subscription.autoRenew} disabled={autoRenewPending} onCheckedChange={onAutoRenew} />
          </label>
        )}
      </div>
    </section>
  );
}
