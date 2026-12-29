"use client";

import { useFormatter, useNow, useTranslations } from "next-intl";
import { notAfter } from "@academyos/frontend-shared/lib/utils/format";
import {
  IconBolt,
  IconBrandWhatsapp,
  IconCircleCheck,
  IconConfetti,
  IconMail,
  IconMailCheck,
  IconShoppingCartX,
  IconTicket,
  IconTrendingUp,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { whatsappHref } from "@/lib/utils/whatsapp";

import { type AbandonedCheckout, useAbandonedCheckouts, useRecoveryActions } from "../../_hooks/use-abandoned-checkouts";
import { ProviderMark } from "../provider-mark";

const DAY_MS = 86_400_000;

export function RecoveryView() {
  const t = useTranslations("recovery");
  const { can } = usePlatform();
  const canNudge = can("PLATFORM_PAYMENTS_REVIEW");
  const money = useMoneyFormat();
  const now = useNow({ updateInterval: 60_000 }).getTime();
  const { data, isPending, isError, refetch } = useAbandonedCheckouts();
  const { nudge, setAutoRemind } = useRecoveryActions();

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  if (isPending || !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const { summary, checkouts, cooldownDays, windowDays } = data;
  const nudgeable = (row: AbandonedCheckout) =>
    Boolean(row.contact.email) && (!row.lastNudgeAt || now - new Date(row.lastNudgeAt).getTime() >= cooldownDays * DAY_MS);
  const targets = checkouts.filter(nudgeable).map((row) => row.order);
  const targetStudents = new Set(checkouts.filter(nudgeable).map((row) => row.platformAccount)).size;
  const autoRemind = setAutoRemind.isPending ? Boolean(setAutoRemind.variables) : data.autoRemind;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="relative isolate overflow-hidden rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -end-16 -top-20 -z-10 size-56 rounded-full bg-warning/15 blur-3xl"
          />
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <IconShoppingCartX className="size-6 text-icon" aria-hidden="true" />
            {t("waitingLabel", { days: windowDays })}
          </p>
          <p className="mt-3 text-4xl font-semibold tabular-nums leading-[1.4] tracking-tight">
            {money(summary.amountMinor, summary.currency)}
          </p>
          <p className="text-sm text-muted-foreground">{t("waitingCount", { count: summary.count })}</p>

          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-success/25 bg-success/[0.06] p-3">
            <IconTrendingUp className="size-5 shrink-0 text-success" aria-hidden="true" />
            <p className="text-sm">
              {summary.recoveredCount
                ? t("recovered", { count: summary.recoveredCount, amount: money(summary.recoveredMinor, summary.currency) })
                : t("recoveredNone")}
            </p>
          </div>
        </section>

        <section className={cn("flex flex-col rounded-2xl border bg-card p-5 shadow-xs transition-colors sm:p-6", autoRemind && "border-primary/40 bg-primary/[0.03]")}>
          <div className="flex items-start justify-between gap-3">
            <p className="flex items-center gap-2 font-medium">
              <IconBolt className={cn("size-6 transition-colors", autoRemind ? "text-primary" : "text-icon")} aria-hidden="true" />
              {t("autoTitle")}
            </p>
            <Switch
              checked={autoRemind}
              disabled={!canNudge || setAutoRemind.isPending}
              aria-label={t("autoTitle")}
              onCheckedChange={(next) => setAutoRemind.mutate(next)}
            />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("autoHint")}</p>
          <p className={cn("mt-auto pt-3 text-xs font-medium", autoRemind ? "text-primary" : "text-muted-foreground")}>
            {autoRemind ? t("autoOn") : t("autoOff")}
          </p>
          {setAutoRemind.error && <p className="mt-1 text-xs text-destructive">{setAutoRemind.error.message}</p>}
        </section>
      </div>

      {checkouts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-16 text-center">
          <IconConfetti className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-md text-sm text-muted-foreground">{t("emptyHint", { days: windowDays })}</p>
          </div>
        </div>
      ) : (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{t("listHint", { days: cooldownDays })}</p>
            {canNudge && (
              <Button variant="outline" disabled={!targets.length || nudge.isPending} onClick={() => nudge.mutate(targets)}>
                {nudge.isPending ? <Spinner data-icon="inline-start" /> : <IconMail data-icon="inline-start" />}
                {t("nudgeAll", { count: targetStudents })}
              </Button>
            )}
          </div>

          {(nudge.data || nudge.error) && (
            <p
              role="status"
              className={cn(
                "flex items-center gap-2 rounded-xl border p-3 text-sm",
                nudge.error ? "border-destructive/30 bg-destructive/[0.06] text-destructive" : "border-success/30 bg-success/[0.06]",
              )}
            >
              {!nudge.error && <IconCircleCheck className="size-4 shrink-0 text-success" aria-hidden="true" />}
              {nudge.error?.message ?? nudge.data?.message}
            </p>
          )}

          <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-xs">
            {checkouts.map((row) => (
              <CheckoutRow
                key={row.order}
                row={row}
                canNudge={canNudge}
                nudgeable={nudgeable(row)}
                pending={nudge.isPending}
                onNudge={() => nudge.mutate([row.order])}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function CheckoutRow({
  row,
  canNudge,
  nudgeable,
  pending,
  onNudge,
}: {
  row: AbandonedCheckout;
  canNudge: boolean;
  nudgeable: boolean;
  pending: boolean;
  onNudge: () => void;
}) {
  const t = useTranslations("recovery");
  const format = useFormatter();
  const money = useMoneyFormat();
  const now = useNow();
  const { platform } = usePlatform();
  const name = row.contact.name || t("unnamed");
  const whatsapp = whatsappHref(
    row.contact.phone,
    t("whatsappText", { name, title: row.title, platform: platform.name }),
  );
  const past = (iso: string) => notAfter(iso, now);

  return (
    <li className="grid grid-cols-1 gap-x-5 gap-y-3 p-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] lg:items-center">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-sm font-semibold text-primary">
          {name.trim().charAt(0)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-medium">{name}</p>
          <p className="truncate text-xs text-muted-foreground">{row.title}</p>
        </div>
      </div>

      <div className="flex min-w-0 items-center gap-3">
        <ProviderMark color={row.method.brandColor} mark={row.method.brandMark} logo={row.method.logo} size="sm" />
        <div className="min-w-0 space-y-0.5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-base font-semibold tabular-nums">{money(row.amountMinor, row.currency)}</span>
            {row.couponCode && (
              <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-medium text-primary">
                <IconTicket className="size-3" aria-hidden="true" />
                <span dir="ltr">{row.couponCode}</span>
              </span>
            )}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {t("rowMeta", { method: row.method.name, when: format.relativeTime(past(row.createdAt), now) })}
            {" · "}
            <span className={row.expired ? "text-muted-foreground" : "font-medium text-warning"}>
              {t(row.expired ? "expired" : "open")}
            </span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
        {whatsapp && (
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<a href={whatsapp} target="_blank" rel="noreferrer" />}
            className="border-[#25D366]/40 text-[#128C4B] hover:bg-[#25D366]/10 hover:text-[#128C4B] dark:text-[#3ddc84]"
          >
            <IconBrandWhatsapp data-icon="inline-start" />
            {t("whatsapp")}
          </Button>
        )}

        {canNudge &&
          (row.lastNudgeAt && !nudgeable ? (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <IconMailCheck className="size-4 text-success" aria-hidden="true" />
              {t("nudged", { when: format.relativeTime(past(row.lastNudgeAt), now) })}
            </span>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={!nudgeable || pending}
              title={row.contact.email ? undefined : t("noEmail")}
              onClick={onNudge}
            >
              <IconMail data-icon="inline-start" />
              {row.contact.email ? t("nudge") : t("noEmailShort")}
            </Button>
          ))}
      </div>
    </li>
  );
}
