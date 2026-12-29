"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconTicket, IconWallet, IconX } from "@easy-edu/icons";

import { WALLET_PATH } from "@/components/features/billing/billing-gate";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { type BillingPeriod, type BillingPlan, planLabel } from "@/hooks/billing/billing.types";
import { useSubscriptionActions, useSubscriptionQuote } from "@/hooks/billing/use-billing";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { platformHref } from "@/lib/utils/platform-path";
import { walletTopUpHref } from "@/lib/utils/return-path";

export function SubscribeDialog({
  choice,
  plan,
  currency,
  onClose,
}: {
  choice: { plan: string; period: BillingPeriod } | null;
  plan: BillingPlan | null;
  currency: string;
  onClose: () => void;
}) {
  const t = useTranslations("billing");
  const date = useDateFormat();
  const money = useMoneyFormat();
  const { platform } = usePlatform();
  const pathname = usePathname();
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [codeOpen, setCodeOpen] = useState(false);
  const quote = useSubscriptionQuote(choice);
  const discounted = useSubscriptionQuote(code ? choice : null, code);
  const { subscribe } = useSubscriptionActions();

  const applied = code && discounted.data?.promoCode ? discounted.data : null;
  const data = applied ?? quote.data;
  const checkingCode = Boolean(code) && discounted.isFetching;
  const scheduled = data?.kind === "SCHEDULED";
  const short = (data?.shortfallMinor ?? 0) > 0;

  const walletHref = platformHref(platform.subdomain, WALLET_PATH);
  const topUpHref = choice
    ? walletTopUpHref(
        walletHref,
        {
          topup: String(data?.shortfallMinor ?? 0),
          platform: platform._id,
          plan: choice.plan,
          period: choice.period,
          ...(applied?.promoCode ? { code: applied.promoCode } : {}),
        },
        pathname,
      )
    : walletHref;

  const clearCode = () => {
    setCode(null);
    setCodeInput("");
    setCodeOpen(false);
  };

  const close = () => {
    clearCode();
    subscribe.reset();
    onClose();
  };

  return (
    <Dialog open={Boolean(choice)} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">
            {plan && choice ? t("confirm.title", { plan: planLabel(plan.name), period: t(`period.${choice.period}`) }) : ""}
          </DialogTitle>
          <DialogDescription>{scheduled ? t("confirm.scheduledHint") : t("confirm.hint")}</DialogDescription>
        </DialogHeader>

        {quote.isPending ? (
          <Skeleton className="h-64 rounded-2xl" />
        ) : quote.isError ? (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{quote.error.message}</AlertDescription>
          </Alert>
        ) : data ? (
          <>
            <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
              <dl className="space-y-2.5 px-5 pt-5 pb-4 text-sm">
                <Row label={t("confirm.price")} value={money(data.priceMinor, currency)} />
                {data.creditMinor > 0 && <Row label={t("confirm.credit")} value={`− ${money(data.creditMinor, currency)}`} tone="success" />}
                {data.discountMinor > 0 && (
                  <Row label={t("confirm.discount", { code: data.promoCode ?? "" })} value={`− ${money(data.discountMinor, currency)}`} tone="success" />
                )}
              </dl>

              {!scheduled && (
                <div className="border-t border-dashed px-5 py-3">
                  {applied ? (
                    <p className="flex items-center gap-2 text-sm">
                      <IconTicket className="size-4 shrink-0 text-success" aria-hidden="true" />
                      <span className="text-muted-foreground">{t("confirm.codeAppliedLabel")}</span>
                      <span className="rounded-md border border-dashed border-success/40 bg-success/10 px-2 py-0.5 font-mono text-xs font-medium tracking-wider text-success" dir="ltr">
                        {applied.promoCode}
                      </span>
                      <button
                        type="button"
                        onClick={clearCode}
                        aria-label={t("confirm.codeRemove")}
                        title={t("confirm.codeRemove")}
                        className="ms-auto grid size-7 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <IconX className="size-4" aria-hidden="true" />
                      </button>
                    </p>
                  ) : codeOpen ? (
                    <form
                      className="space-y-1.5"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const next = codeInput.trim().toUpperCase();
                        if (next) setCode(next);
                      }}
                    >
                      <div className="flex gap-2">
                        <Input
                          dir="ltr"
                          autoFocus
                          value={codeInput}
                          maxLength={24}
                          placeholder={t("confirm.codePlaceholder")}
                          aria-label={t("confirm.codePlaceholder")}
                          aria-invalid={Boolean(code) && discounted.isError}
                          className="font-mono tracking-wider placeholder:font-sans placeholder:tracking-normal"
                          onChange={(event) => {
                            setCodeInput(event.target.value.toUpperCase().replace(/\s/g, ""));
                            setCode(null);
                          }}
                        />
                        <Button type="submit" variant="outline" disabled={!codeInput.trim() || checkingCode}>
                          {checkingCode && <Spinner data-icon="inline-start" />}
                          {t("confirm.codeApply")}
                        </Button>
                      </div>
                      {code && discounted.isError && (
                        <p className="text-xs text-destructive" role="alert">
                          {discounted.error.message}
                        </p>
                      )}
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCodeOpen(true)}
                      className="flex items-center gap-2 rounded text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <IconTicket className="size-4" aria-hidden="true" />
                      {t("confirm.codeAsk")}
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-end justify-between gap-4 border-t bg-gradient-to-b from-primary/[0.07] to-primary/[0.02] px-5 py-4">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-medium">{scheduled ? t("confirm.dueLater") : t("confirm.total")}</p>
                  <p className="text-xs text-muted-foreground">
                    {scheduled ? t("confirm.startsOn") : t("confirm.validUntil")} {date.long(scheduled ? data.startsAt : data.endsAt, "—")}
                  </p>
                </div>
                <p className="shrink-0 text-2xl font-semibold tracking-tight tabular-nums">{money(scheduled ? data.priceMinor : data.totalMinor, currency)}</p>
              </div>

              {!scheduled && (
                <div className="space-y-2 border-t px-5 py-3.5">
                  <p className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <IconWallet className="size-4 text-icon" aria-hidden="true" />
                      {t("confirm.walletLabel")}
                    </span>
                    <span className="font-medium tabular-nums">{money(data.balanceMinor, currency)}</span>
                  </p>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="presentation">
                    <div
                      className={short ? "h-full rounded-full bg-destructive/70" : "h-full rounded-full bg-success"}
                      style={{ width: `${data.totalMinor > 0 ? Math.min(100, Math.max(3, (data.balanceMinor / data.totalMinor) * 100)) : 100}%` }}
                    />
                  </div>
                  <p className={short ? "text-xs font-medium text-destructive" : "text-xs text-muted-foreground"}>
                    {short ? t("confirm.shortfall", { amount: money(data.shortfallMinor, currency) }) : t("confirm.covered")}
                  </p>
                </div>
              )}
            </div>
          </>
        ) : null}

        {subscribe.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{subscribe.error.message}</AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {t("confirm.cancel")}
          </Button>
          {short && !scheduled ? (
            <Button nativeButton={false} render={<Link href={topUpHref} />}>
              {t("confirm.topUp", { amount: money(data?.shortfallMinor ?? 0, currency) })}
            </Button>
          ) : (
            <Button
              disabled={!data || subscribe.isPending || checkingCode}
              onClick={() => choice && subscribe.mutate(applied?.promoCode ? { ...choice, code: applied.promoCode } : choice, { onSuccess: close })}
            >
              {subscribe.isPending && <Spinner data-icon="inline-start" />}
              {scheduled ? t("confirm.schedule") : t("confirm.pay", { amount: money(data?.totalMinor ?? 0, currency) })}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "success" }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={tone === "success" ? "font-medium text-success" : "font-medium"}>
        {value}
      </dd>
    </div>
  );
}
