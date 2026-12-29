"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconCreditCard, IconLock } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import type { BillingGateway } from "@/hooks/billing/billing.types";
import { type GatewayPaymentInput, useGatewayPaymentQuote, useStartGatewayPayment } from "@/hooks/billing/use-billing";
import { toMinor, useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import type { TopUpIntent, TopUpPack } from "./top-up-dialog";
import { TOPUP_MIN_MINOR } from "@academyos/constants";

const QUOTE_DELAY_MS = 400;

export function GatewayPayForm({
  gateway,
  currency,
  defaultAmountMinor,
  intent,
  pack = null,
  returnPath,
  onCancel,
  onStarted,
}: {
  gateway: BillingGateway;
  currency: string;
  defaultAmountMinor: number;
  intent: TopUpIntent | null;
  pack?: TopUpPack | null;
  returnPath: string;
  onCancel: () => void;
  onStarted: (paymentId: string) => void;
}) {
  const t = useTranslations("wallet.gateway");
  const money = useMoneyFormat();
  const start = useStartGatewayPayment();

  const [amount, setAmount] = useState(defaultAmountMinor ? String(defaultAmountMinor / 100) : "");
  const [settled, setSettled] = useState(toMinor(amount));
  useEffect(() => {
    const timer = setTimeout(() => setSettled(toMinor(amount)), QUOTE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [amount]);

  const input: GatewayPaymentInput | null = intent
    ? { gateway: gateway.key, intent }
    : pack
      ? { gateway: gateway.key, pack }
      : settled && settled >= TOPUP_MIN_MINOR
      ? { gateway: gateway.key, amountMinor: settled }
      : null;
  const quote = useGatewayPaymentQuote(input);

  const pay = (event: React.FormEvent) => {
    event.preventDefault();
    if (!input || !quote.data) return;
    const tab = window.open("", "_blank");
    start.mutate({ ...input, returnPath }, {
      onSuccess: (result) => {
        if (!tab || tab.closed) {
          window.location.assign(result.checkoutUrl);
          return;
        }
        tab.opener = null;
        tab.location.href = result.checkoutUrl;
        onStarted(result.payment._id);
      },
      onError: () => tab?.close(),
    });
  };

  const failure = start.error?.message ?? quote.error?.message ?? null;
  const busy = start.isPending || start.isSuccess;

  return (
    <form onSubmit={pay} noValidate className="contents">
      {!intent && !pack && (
        <Field>
          <FieldLabel htmlFor="gateway-amount">{t("amount", { currency })}</FieldLabel>
          <Input
            id="gateway-amount"
            inputMode="decimal"
            dir="ltr"
            className="text-start"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="500"
          />
          {settled !== null && settled < TOPUP_MIN_MINOR && (
            <p className="text-xs text-muted-foreground">{t("minimum", { amount: money(TOPUP_MIN_MINOR, currency) })}</p>
          )}
        </Field>
      )}

      {quote.isFetching && !quote.data ? (
        <Skeleton className="h-28 rounded-2xl" />
      ) : quote.data ? (
        <dl className="space-y-2 rounded-2xl bg-muted/50 p-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">{intent ? t("forPlan") : pack ? t("forPack") : t("toWallet")}</dt>
            <dd className="font-medium">{money(quote.data.amountMinor, currency)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">{t("fee")}</dt>
            <dd className="font-medium">{money(quote.data.feeMinor, currency)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-dashed pt-2">
            <dt className="font-medium">{t("total")}</dt>
            <dd className="text-lg font-bold">{money(quote.data.totalMinor, currency)}</dd>
          </div>
        </dl>
      ) : null}

      {(intent || pack) && quote.data && quote.data.amountMinor > 0 && (
        <p className="text-sm text-muted-foreground">{intent ? t("intentHint") : t("packHint")}</p>
      )}

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <IconLock className="size-4 shrink-0" aria-hidden="true" />
        {t("secure", { name: gateway.name })}
      </p>

      {failure && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={!quote.data || busy}>
          {busy ? <Spinner data-icon="inline-start" /> : <IconCreditCard data-icon="inline-start" />}
          {quote.data ? t("pay", { amount: money(quote.data.totalMinor, currency) }) : t("payPlain")}
        </Button>
      </DialogFooter>
    </form>
  );
}
