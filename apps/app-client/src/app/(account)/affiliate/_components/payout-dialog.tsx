"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconCash, IconCircleCheck, IconWallet } from "@easy-edu/icons";
import { cn } from "cn";

import { IconBadge } from "@/components/custom/icon-badge";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { ApiError } from "@/lib/apis/graphql-client";
import { PROFILE_ROUTE, WALLET_ROUTE } from "@/lib/constants/auth.constant";

import { AFFILIATE_LIMITS, PAYOUT_METHODS, type PayoutKind, type PayoutMethod, type PayoutTarget, useAffiliateActions } from "../_hooks/use-affiliate";
import { CURRENCY } from "./affiliate-view";

export function PayoutDialog({
  open,
  onClose,
  availableMinor,
  minPayoutMinor,
  lastTarget,
}: {
  open: boolean;
  onClose: () => void;
  availableMinor: number;
  minPayoutMinor: number;
  lastTarget: PayoutTarget | null;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[92svh] max-w-lg overflow-y-auto">
        {open && <PayoutBody key={String(open)} onClose={onClose} availableMinor={availableMinor} minPayoutMinor={minPayoutMinor} lastTarget={lastTarget} />}
      </DialogContent>
    </Dialog>
  );
}

function PayoutBody({
  onClose,
  availableMinor,
  minPayoutMinor,
  lastTarget,
}: {
  onClose: () => void;
  availableMinor: number;
  minPayoutMinor: number;
  lastTarget: PayoutTarget | null;
}) {
  const t = useTranslations("affiliate");
  const money = useMoneyFormat();
  const { requestPayout } = useAffiliateActions();
  const [kind, setKind] = useState<PayoutKind>(availableMinor >= minPayoutMinor ? "cash" : "wallet_credit");
  const [method, setMethod] = useState<PayoutMethod>(lastTarget?.method ?? "wallet");
  const [holderName, setHolderName] = useState(lastTarget?.holderName ?? "");
  const [phone, setPhone] = useState(lastTarget?.phone ?? "");

  const belowMinimum = availableMinor < minPayoutMinor;
  const cashReady = !belowMinimum && holderName.trim().length >= 3 && phone.trim().length >= 10;
  const ready = kind === "cash" ? cashReady : availableMinor > 0;
  const error = requestPayout.error;
  const phoneMissing = error instanceof ApiError && error.code === "AFFILIATE_PHONE_REQUIRED";

  if (requestPayout.isSuccess) {
    const payout = requestPayout.data.payout;
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <IconCircleCheck className="size-9 text-success" aria-hidden="true" />
        <DialogTitle className="text-lg font-semibold">{requestPayout.data.message}</DialogTitle>
        <DialogDescription>
          {payout.kind === "cash"
            ? t("payout.doneCash", { amount: money(payout.amountMinor, CURRENCY) })
            : t("payout.doneWallet", { amount: money(payout.amountMinor, CURRENCY) })}
        </DialogDescription>
        <div className="mt-2 flex gap-2">
          {payout.kind === "wallet_credit" && (
            <Button variant="outline" nativeButton={false} render={<Link href={WALLET_ROUTE} />}>
              {t("payout.openWallet")}
            </Button>
          )}
          <Button onClick={onClose}>{t("close")}</Button>
        </div>
      </div>
    );
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    requestPayout.mutate(kind === "cash" ? { kind, target: { method, holderName: holderName.trim(), phone: phone.trim() } } : { kind });
  };

  const options = [
    { kind: "cash" as const, icon: IconCash, hint: t("payout.cashHint", { min: money(minPayoutMinor, CURRENCY) }) },
    { kind: "wallet_credit" as const, icon: IconWallet, hint: t("payout.walletHint") },
  ];

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <DialogHeader>
        <DialogTitle className="text-lg font-semibold">{t("payout.title")}</DialogTitle>
        <DialogDescription>{t("payout.hint", { amount: money(availableMinor, CURRENCY) })}</DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t("payout.kindLabel")}>
        {options.map((option) => (
          <button
            key={option.kind}
            type="button"
            role="radio"
            aria-checked={kind === option.kind}
            onClick={() => setKind(option.kind)}
            className={cn(
              "flex items-start gap-3 rounded-2xl border p-4 text-start transition-colors",
              kind === option.kind ? "border-primary bg-primary/5" : "hover:bg-muted/50",
            )}
          >
            <IconBadge icon={option.icon} size="md" />
            <span className="space-y-1">
              <span className="block font-medium">{t(`payout.kind.${option.kind}`)}</span>
              <span className="block text-xs text-muted-foreground">{option.hint}</span>
            </span>
          </button>
        ))}
      </div>

      {kind === "cash" &&
        (belowMinimum ? (
          <Alert>
            <IconAlertCircle />
            <AlertDescription>{t("payout.belowMinimum", { min: money(minPayoutMinor, CURRENCY) })}</AlertDescription>
          </Alert>
        ) : (
          <FieldGroup>
            <Field>
              <FieldLabel>{t("payout.methodLabel")}</FieldLabel>
              <div className="flex h-10 rounded-lg bg-muted p-0.5">
                {PAYOUT_METHODS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setMethod(option)}
                    className={cn(
                      "flex-1 rounded-[7px] text-sm font-medium transition-colors",
                      method === option ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t(`payout.method.${option}`)}
                  </button>
                ))}
              </div>
            </Field>
            <Field>
              <FieldLabel htmlFor="payout-holder">{t("payout.holderName")}</FieldLabel>
              <Input id="payout-holder" autoComplete="name" maxLength={AFFILIATE_LIMITS.holderName} value={holderName} onChange={(event) => setHolderName(event.target.value)} />
              <FieldDescription>{t("payout.holderHint")}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="payout-phone">{t("payout.phone")}</FieldLabel>
              <Input id="payout-phone" dir="ltr" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="01xxxxxxxxx" value={phone} onChange={(event) => setPhone(event.target.value)} />
            </Field>
          </FieldGroup>
        ))}

      {error && (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertDescription className="space-y-2">
            <p>{error.message}</p>
            {phoneMissing && (
              <Button size="sm" variant="outline" nativeButton={false} render={<Link href={PROFILE_ROUTE} />}>
                {t("payout.verifyPhone")}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={!ready || requestPayout.isPending}>
          {requestPayout.isPending && <Spinner />}
          {kind === "cash" ? t("payout.submitCash") : t("payout.submitWallet", { amount: money(availableMinor, CURRENCY) })}
        </Button>
      </DialogFooter>
    </form>
  );
}
