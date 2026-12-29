"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconAlertCircle, IconCircleCheck, IconPencilCheck, IconSparkles } from "@easy-edu/icons";
import { cn } from "cn";

import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { type QuotaPack, UNLIMITED, pick } from "@/hooks/billing/billing.types";
import {
  useAtlasCredits,
  useBuyQuotaPack,
  useMyPayment,
  usePlatformEntitlements,
  useQuotaPacks,
  useWallet,
} from "@/hooks/billing/use-billing";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { walletTopUpHref } from "@/lib/utils/return-path";

const LOW_RATIO = 0.1;

const QUOTAS = [
  { key: "atlas_credits", copy: "credits", icon: IconSparkles, per: 1000 },
  { key: "ai_essay_grading", copy: "essays", icon: IconPencilCheck, per: 1 },
] as const;
type Quota = (typeof QUOTAS)[number];

type QuotaStatus = { limit: number; used: number; extra: number; remaining: number | null; resetsAt: string | null };

export function AtlasCreditsSection({ canBuy, walletHref }: { canBuy: boolean; walletHref: string }) {
  const t = useTranslations("billing.quotas");
  const params = useSearchParams();
  const credits = useAtlasCredits();
  const entitlements = usePlatformEntitlements();
  const packs = useQuotaPacks(canBuy);
  const [selected, setSelected] = useState<Quota["key"]>("atlas_credits");

  const ref = useRef<HTMLElement>(null);
  const paymentParam = params.get("payment");
  const returned = useMyPayment(paymentParam && /^[a-f0-9]{24}$/i.test(paymentParam) ? paymentParam : null);
  const returnedPack = returned.data?.purpose === "QUOTA_PACK" ? returned.data.pack?.key : null;
  const ready = !credits.isPending && !entitlements.isPending;
  const [shownReturn, setShownReturn] = useState<string | null>(null);
  if (returnedPack && packs.data && shownReturn !== returnedPack) {
    setShownReturn(returnedPack);
    const entitlement = packs.data.find((pack) => pack.key === returnedPack)?.entitlement;
    const match = QUOTAS.find((quota) => quota.key === entitlement);
    if (match) setSelected(match.key);
  }
  useEffect(() => {
    if (returnedPack && ready) ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [returnedPack, ready]);

  if (!ready) return <Skeleton className="h-80 rounded-3xl" />;

  const statusOf = (key: string): QuotaStatus | null => {
    if (key === "atlas_credits") return credits.data ? { ...credits.data } : null;
    const row = entitlements.data?.entitlements.find((entry) => entry.key === key);
    if (!row || row.limit === null) return null;
    const used = row.used ?? 0;
    const extra = row.extra ?? 0;
    return {
      limit: row.limit,
      used,
      extra,
      remaining: row.limit === UNLIMITED ? null : Math.max(0, row.limit - used) + extra,
      resetsAt: credits.data?.resetsAt ?? null,
    };
  };
  const quotas = QUOTAS.flatMap((quota) => {
    const status = statusOf(quota.key);
    return status ? [{ quota, status }] : [];
  });
  if (quotas.length === 0) return null;
  const current = quotas.find((entry) => entry.quota.key === selected) ?? quotas[0];

  return (
    <section ref={ref} id="atlas-credits" className="scroll-mt-24 space-y-5">
      <div>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2" role="tablist" aria-label={t("title")}>
        {quotas.map(({ quota, status }) => (
          <BalanceCard
            key={quota.key}
            quota={quota}
            status={status}
            selected={quota.key === current.quota.key}
            onSelect={() => setSelected(quota.key)}
          />
        ))}
      </div>
      <p className="px-1 text-xs text-muted-foreground">{t("order")}</p>

      <div role="tabpanel" className="rounded-3xl border bg-card/60 p-4 sm:p-6">
        <PacksPanel
          key={current.quota.key}
          quota={current.quota}
          status={current.status}
          canBuy={canBuy}
          packs={(packs.data ?? []).filter((pack) => pack.entitlement === current.quota.key)}
          packsPending={packs.isPending}
          walletHref={walletHref}
        />
      </div>
    </section>
  );
}

function useQuotaText(quota: Quota) {
  const shared = useTranslations("billing.credits");
  const own = useTranslations(`billing.${quota.copy}`);
  return (key: string, values?: Record<string, string | number>) => (own.has(key) ? own(key, values) : shared(key, values));
}

function BalanceCard({ quota, status, selected, onSelect }: { quota: Quota; status: QuotaStatus; selected: boolean; onSelect: () => void }) {
  const t = useQuotaText(quota);
  const format = useFormatter();
  const date = useDateFormat();

  const unlimited = status.remaining === null;
  const remaining = status.remaining ?? 0;
  const monthLeft = Math.max(0, status.limit - status.used);
  const ratio = status.limit > 0 ? monthLeft / status.limit : 0;
  const low = !unlimited && status.limit > 0 && remaining <= status.limit * LOW_RATIO;
  const Icon = quota.icon;

  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onSelect}
      className={cn(
        "relative flex items-center gap-5 overflow-hidden rounded-3xl border p-5 text-start outline-none transition-all focus-visible:ring-3 focus-visible:ring-ring/50",
        selected
          ? "border-primary/40 bg-gradient-to-br from-primary/[0.08] via-card to-card shadow-lg shadow-primary/10 ring-1 ring-primary/15"
          : "bg-card hover:border-primary/30 hover:shadow-md",
      )}
    >
      <span
        aria-hidden="true"
        className={cn("pointer-events-none absolute -top-20 end-[-4rem] size-48 rounded-full blur-3xl", selected ? "bg-primary/15" : "bg-primary/[0.04]")}
      />
      <CreditRing ratio={unlimited ? 1 : ratio} tone={remaining === 0 && !unlimited ? "danger" : low ? "warning" : "primary"}>
        <RingValue text={unlimited ? "∞" : format.number(remaining)} />
        <span className="text-[11px] text-muted-foreground">{t("unit")}</span>
      </CreditRing>

      <div className="relative min-w-0 flex-1 space-y-2">
        <p className="flex items-center gap-2 font-semibold">
          <Icon className={cn("size-6 shrink-0", selected ? "text-primary" : "text-icon")} aria-hidden="true" />
          {t("title")}
        </p>
        {unlimited ? (
          <p className="text-sm text-muted-foreground">{t("unlimited")}</p>
        ) : status.limit === 0 ? (
          <p className="text-sm text-muted-foreground">{t("notIncludedShort")}</p>
        ) : (
          <dl className="space-y-1 text-sm">
            <div className="flex flex-wrap gap-x-1.5">
              <dt className="text-muted-foreground">{t("monthly")}:</dt>
              <dd className="font-medium tabular-nums">{t("monthlyValueNoDate", { left: format.number(monthLeft), limit: format.number(status.limit) })}</dd>
            </div>
            <div className="flex flex-wrap gap-x-1.5">
              <dt className="text-muted-foreground">{t("extra")}:</dt>
              <dd className="font-medium tabular-nums">{format.number(status.extra)}</dd>
            </div>
            {status.resetsAt && <p className="text-xs text-muted-foreground">{t("renews", { date: date.long(status.resetsAt) })}</p>}
          </dl>
        )}
      </div>
    </button>
  );
}

function PacksPanel({
  quota,
  status,
  canBuy,
  packs,
  packsPending,
  walletHref,
}: {
  quota: Quota;
  status: QuotaStatus;
  canBuy: boolean;
  packs: QuotaPack[];
  packsPending: boolean;
  walletHref: string;
}) {
  const t = useQuotaText(quota);
  const locale = useLocale();
  const format = useFormatter();
  const money = useMoneyFormat();
  const pathname = usePathname();
  const { platform } = usePlatform();
  const confirm = useConfirm();
  const wallet = useWallet();
  const buy = useBuyQuotaPack();

  const unlimited = status.remaining === null;
  const balance = wallet.data?.balanceMinor ?? 0;
  const currency = wallet.data?.currency ?? "EGP";
  const list = [...packs].sort((a, b) => a.amount - b.amount);
  const unit = (pack: QuotaPack) => pack.priceMinor / pack.amount;
  const priciest = Math.max(...list.map(unit), 0);
  const best = list.length > 1 ? list.reduce((a, b) => (unit(b) < unit(a) ? b : a)) : null;

  if (unlimited) return <p className="py-6 text-center text-sm text-muted-foreground">{t("unlimited")}</p>;
  if (status.limit === 0) {
    return (
      <Alert>
        <IconAlertCircle />
        <AlertDescription>{t("notIncluded")}</AlertDescription>
      </Alert>
    );
  }
  if (!canBuy) return <p className="py-6 text-center text-sm text-muted-foreground">{t("ownerOnly")}</p>;

  const purchase = async (pack: QuotaPack) => {
    const ok = await confirm({
      title: t("confirmTitle", { name: pick(pack.name, locale) }),
      description: t("confirmHint", { price: money(pack.priceMinor, currency), amount: format.number(pack.amount) }),
      confirmLabel: t("buy"),
    });
    if (ok) buy.mutate(pack.key);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="font-semibold">{t("packsTitle")}</h3>
          <p className="text-sm text-muted-foreground">{t("packsHint")}</p>
        </div>
        <p className="text-sm text-muted-foreground">
          {t("walletBalance")} <span className="font-semibold text-foreground tabular-nums">{money(balance, currency)}</span>
        </p>
      </div>

      {buy.isSuccess && (
        <Alert variant="success">
          <IconCircleCheck />
          <AlertDescription>{t("bought", { added: format.number(buy.data.added) })}</AlertDescription>
        </Alert>
      )}
      {buy.error && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{buy.error.message}</AlertDescription>
        </Alert>
      )}

      {packsPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-60 rounded-3xl" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((pack) => {
            const featured = pack.key === best?.key;
            const short = Math.max(0, pack.priceMinor - balance);
            const saving = priciest ? Math.round((1 - unit(pack) / priciest) * 100) : 0;
            const busy = buy.isPending && buy.variables === pack.key;
            return (
              <li
                key={pack.key}
                className={cn(
                  "relative flex flex-col overflow-hidden rounded-3xl border p-5 transition-shadow",
                  featured
                    ? "border-primary/40 bg-gradient-to-b from-primary/[0.09] via-card to-card shadow-lg shadow-primary/10 ring-1 ring-primary/15"
                    : "bg-card hover:shadow-md",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn("pointer-events-none absolute -top-16 end-[-3rem] size-40 rounded-full blur-3xl", featured ? "bg-primary/20" : "bg-primary/[0.06]")}
                />
                <div className="relative flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-muted-foreground">{pick(pack.name, locale)}</p>
                  {featured ? (
                    <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">{t("best")}</span>
                  ) : saving > 0 ? (
                    <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">{t("save", { percent: saving })}</span>
                  ) : null}
                </div>

                <p className="relative mt-4 flex items-baseline gap-1.5">
                  <span className="text-4xl font-bold tracking-tight tabular-nums">{format.number(pack.amount)}</span>
                  <span className="text-sm text-muted-foreground">{t("unit")}</span>
                </p>
                <p className="relative mt-1 text-xl font-semibold tabular-nums">{money(pack.priceMinor, currency)}</p>
                <p className="relative mt-1 text-xs text-muted-foreground">
                  {quota.per === 1
                    ? t("ratePerOne", { price: money(Math.round(unit(pack)), currency) })
                    : t("rate", { price: money(Math.round(unit(pack) * quota.per), currency), per: format.number(quota.per) })}
                </p>
                {featured && saving > 0 && <p className="relative mt-2 text-xs font-medium text-success">{t("save", { percent: saving })}</p>}

                <div className="relative mt-auto pt-5">
                  {short > 0 ? (
                    <Button
                      className="w-full"
                      variant={featured ? "default" : "outline"}
                      nativeButton={false}
                      render={<Link href={walletTopUpHref(walletHref, { topup: String(short), pack: pack.key, platform: platform._id }, pathname)} />}
                    >
                      {t("topUp", { amount: money(short, currency) })}
                    </Button>
                  ) : (
                    <Button className="w-full" variant={featured ? "default" : "outline"} disabled={buy.isPending} onClick={() => purchase(pack)}>
                      {busy && <Spinner />}
                      {busy ? t("buying") : t("buy")}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function RingValue({ text }: { text: string }) {
  const size = text.length <= 3 ? "text-2xl" : text.length <= 5 ? "text-xl" : "text-base";
  return <span className={cn("font-bold leading-none tracking-tight tabular-nums", size)}>{text}</span>;
}

function CreditRing({ ratio, tone, children }: { ratio: number; tone: "primary" | "warning" | "danger"; children: React.ReactNode }) {
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative grid size-28 shrink-0 place-items-center">
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="5" className="stroke-muted" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.min(1, Math.max(0, ratio)))}
          className={cn(
            "transition-[stroke-dashoffset] duration-700",
            tone === "danger" ? "stroke-destructive" : tone === "warning" ? "stroke-warning" : "stroke-primary",
          )}
        />
      </svg>
      <div className="relative flex max-w-[72%] flex-col items-center gap-1 leading-tight">{children}</div>
    </div>
  );
}
