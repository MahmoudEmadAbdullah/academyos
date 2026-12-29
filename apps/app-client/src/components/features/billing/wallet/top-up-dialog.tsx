"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  IconAlertCircle,
  IconBuildingBank,
  IconCircleCheck,
  IconCreditCard,
  IconDeviceMobile,
  IconPhotoUp,
  IconReceipt,
  IconSend,
} from "@easy-edu/icons";
import { cn } from "cn";

import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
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
import { Field, FieldGroup, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { type BillingPeriod, type TransferMethod, pick } from "@/hooks/billing/billing.types";
import { useBillingGateways, useTopUpActions, useTransferMethods } from "@/hooks/billing/use-billing";
import { toMinor, useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { GatewayPayForm } from "./gateway-pay-form";
import { PAYMENT_PROOF_MAX_BYTES } from "@academyos/constants";

export type TopUpIntent = { platform: string; plan: string; period: BillingPeriod; code?: string | null };
export type TopUpPack = { platform: string; pack: string };

const KIND_ICON = { WALLET: IconDeviceMobile, INSTAPAY: IconSend, BANK: IconBuildingBank } as const;
const PROOF_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function TopUpDialog({
  open,
  onClose,
  currency,
  defaultAmountMinor,
  intent,
  pack = null,
  returnPath,
  onPaymentStarted,
}: {
  open: boolean;
  onClose: () => void;
  currency: string;
  defaultAmountMinor: number;
  intent: TopUpIntent | null;
  pack?: TopUpPack | null;
  returnPath: string;
  onPaymentStarted: (paymentId: string) => void;
}) {
  const t = useTranslations("wallet");
  const locale = useLocale();
  const money = useMoneyFormat();
  const methods = useTransferMethods(open);
  const gateways = useBillingGateways(open);
  const { create } = useTopUpActions();
  const gateway = gateways.data?.[0] ?? null;
  const [mode, setMode] = useState<"gateway" | "transfer" | null>(null);
  const active = mode ?? (gateway ? "gateway" : "transfer");

  const [methodId, setMethodId] = useState<string | null>(null);
  const [amount, setAmount] = useState(defaultAmountMinor ? String(defaultAmountMinor / 100) : "");
  const [sender, setSender] = useState("");
  const [reference, setReference] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const list = methods.data ?? [];
  const method: TransferMethod | null = list.find((item) => item._id === methodId) ?? list[0] ?? null;
  const amountMinor = toMinor(amount);

  const close = () => {
    create.reset();
    setSent(false);
    setProblem(null);
    setProof(null);
    setSender("");
    setReference("");
    setMode(null);
    onClose();
  };

  const pickProof = (file: File | null) => {
    setProblem(null);
    if (!file) return setProof(null);
    if (!PROOF_TYPES.includes(file.type)) return setProblem(t("form.proofType"));
    if (file.size > PAYMENT_PROOF_MAX_BYTES) return setProblem(t("form.proofSize"));
    setProof(file);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!method) return;
    if (!amountMinor) return setProblem(t("form.amountInvalid"));
    if (sender.trim().length < 4) return setProblem(t("form.senderInvalid"));
    if (!proof) return setProblem(t("form.proofRequired"));
    setProblem(null);

    create.mutate(
      {
        amountMinor,
        method: method._id,
        senderNumber: sender.trim(),
        reference: reference.trim() || null,
        proof,
        intent,
      },
      { onSuccess: () => setSent(true) },
    );
  };

  const failure =
    problem ?? (create.error ? (create.error.message === "UPLOAD_FAILED" ? t("form.uploadFailed") : create.error.message) : null);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-h-[92svh] max-w-lg overflow-y-auto">
        {sent ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <IconCircleCheck className="size-12 text-success" aria-hidden="true" />
            <DialogTitle className="text-lg font-semibold">{t("sent.title")}</DialogTitle>
            <DialogDescription className="max-w-sm">{intent ? t("sent.bodySubscription") : t("sent.body")}</DialogDescription>
            <Button className="mt-2" onClick={close}>
              {t("sent.done")}
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">{t("dialog.title")}</DialogTitle>
              <DialogDescription>
                {active === "gateway"
                  ? pack
                    ? t("gateway.hintPack")
                    : t("gateway.hint")
                  : intent
                    ? t("dialog.hintSubscription")
                    : pack
                      ? t("dialog.hintPack")
                      : t("dialog.hint")}
              </DialogDescription>
            </DialogHeader>

            {intent?.code && (
              <p className="rounded-xl border border-success/30 bg-success/5 px-3.5 py-2.5 text-sm text-success">
                {t("dialog.promoReserved", { code: intent.code })}
              </p>
            )}

            {gateway && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t("mode.label")}>
                {(["gateway", "transfer"] as const).map((key) => {
                  const Icon = key === "gateway" ? IconCreditCard : IconReceipt;
                  const selected = active === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setMode(key)}
                      className={cn(
                        "flex items-start gap-2.5 rounded-xl border p-3 text-start text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                        selected ? "border-primary bg-secondary/50" : "hover:border-primary/40",
                      )}
                    >
                      <Icon className={cn("mt-0.5 size-6 shrink-0", selected ? "text-primary" : "text-icon")} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block font-medium">{t(`mode.${key}`)}</span>
                        <span className="block text-xs text-muted-foreground">{t(`mode.${key}Hint`)}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
        {!sent && active === "gateway" && gateway && (
          <GatewayPayForm
            gateway={gateway}
            currency={currency}
            defaultAmountMinor={defaultAmountMinor}
            intent={intent}
            pack={pack}
            returnPath={returnPath}
            onCancel={close}
            onStarted={(paymentId) => {
              close();
              onPaymentStarted(paymentId);
            }}
          />
        )}
        {!sent && active === "transfer" && (
          <form onSubmit={submit} noValidate className="contents">
            {methods.isPending ? (
              <Skeleton className="h-28 rounded-2xl" />
            ) : methods.isError ? (
              <Alert variant="destructive">
                <IconAlertCircle />
                <AlertDescription>{methods.error.message}</AlertDescription>
              </Alert>
            ) : !method ? (
              <Alert>
                <IconAlertCircle />
                <AlertDescription>{t("dialog.noMethods")}</AlertDescription>
              </Alert>
            ) : (
              <>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">{t("dialog.stepTransfer")}</legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup">
                    {list.map((item) => {
                      const Icon = KIND_ICON[item.kind] ?? IconSend;
                      const active = item._id === method._id;
                      return (
                        <button
                          key={item._id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setMethodId(item._id)}
                          className={cn(
                            "flex items-center gap-2.5 rounded-xl border p-3 text-start text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                            active ? "border-primary bg-secondary/50" : "hover:border-primary/40",
                          )}
                        >
                          <Icon className={cn("size-6 shrink-0", active ? "text-primary" : "text-icon")} aria-hidden="true" />
                          <span className="min-w-0 truncate font-medium">{pick(item.label, locale)}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl bg-muted/50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">{t("dialog.transferTo")}</p>
                        <p className="truncate text-xl font-bold tracking-wide">
                          <LtrText>{method.number}</LtrText>
                        </p>
                        {method.holderName && <p className="text-xs text-muted-foreground">{method.holderName}</p>}
                      </div>
                      <CopyButton value={method.number} />
                    </div>
                    {pick(method.instructions, locale) && (
                      <p className="mt-3 border-t border-dashed pt-3 text-sm text-muted-foreground">
                        {pick(method.instructions, locale)}
                      </p>
                    )}
                  </div>
                </fieldset>

                <FieldGroup>
                  <p className="text-sm font-medium">{t("dialog.stepDetails")}</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="topup-amount">{t("form.amount", { currency })}</FieldLabel>
                      <Input
                        id="topup-amount"
                        inputMode="decimal"
                        dir="ltr"
                        className="text-start"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        placeholder="500"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="topup-sender">{t("form.sender")}</FieldLabel>
                      <Input
                        id="topup-sender"
                        inputMode="tel"
                        dir="ltr"
                        className="text-start"
                        value={sender}
                        onChange={(event) => setSender(event.target.value)}
                        placeholder="01012345678"
                      />
                    </Field>
                  </div>
                  <Field>
                    <FieldLabel htmlFor="topup-reference">{t("form.reference")}</FieldLabel>
                    <Input
                      id="topup-reference"
                      dir="ltr"
                      className="text-start"
                      value={reference}
                      onChange={(event) => setReference(event.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="topup-proof">{t("form.proof")}</FieldLabel>
                    <label
                      htmlFor="topup-proof"
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-xl border border-dashed p-3 text-sm transition-colors hover:border-primary/50",
                        proof && "border-solid border-success/50 bg-success/5",
                      )}
                    >
                      <IconPhotoUp className={cn("size-6 shrink-0", proof ? "text-success" : "text-icon")} aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{proof ? proof.name : t("form.proofPick")}</span>
                    </label>
                    <input
                      id="topup-proof"
                      type="file"
                      accept={PROOF_TYPES.join(",")}
                      className="sr-only"
                      onChange={(event) => pickProof(event.target.files?.[0] ?? null)}
                    />
                  </Field>
                </FieldGroup>
              </>
            )}

            {failure && (
              <Alert variant="destructive">
                <IconAlertCircle />
                <AlertDescription>{failure}</AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>
                {t("form.cancel")}
              </Button>
              <Button type="submit" disabled={!method || create.isPending}>
                {create.isPending && <Spinner data-icon="inline-start" />}
                {amountMinor ? t("form.submitAmount", { amount: money(amountMinor, currency) }) : t("form.submit")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
