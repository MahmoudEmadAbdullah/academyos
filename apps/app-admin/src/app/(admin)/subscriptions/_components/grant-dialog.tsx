"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconAlertCircle } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import {
  BILLING_PERIODS,
  type BillingPeriod,
  type GrantMethod,
  type SubscriptionRow,
  useGrantPlans,
  useGrantSubscription,
} from "../_hooks/use-subscriptions";
import type { EnumValue, SubscriptionPeriod } from "@academyos/enums";

const REASON_MAX = 300;
const GRANT_METHODS: GrantMethod[] = ["OFFLINE", "COMPLIMENTARY"];

const toMinor = (value: string): number | null => {
  const number = Number(value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/,/g, ""));
  return Number.isFinite(number) && number > 0 ? Math.round(number * 100) : null;
};

export function GrantDialog({ target, onClose }: { target: SubscriptionRow | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">{target?.platform && <Body key={target._id} row={target} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ row, onClose }: { row: SubscriptionRow; onClose: () => void }) {
  const t = useTranslations("subscriptions");
  const common = useTranslations("common");
  const money = useMoneyFormat();
  const arabic = useLocale().startsWith("ar");
  const plans = useGrantPlans(true);
  const grant = useGrantSubscription();

  const [plan, setPlan] = useState<string | null>(null);
  const [period, setPeriod] = useState<BillingPeriod>("MONTHLY");
  const [method, setMethod] = useState<GrantMethod | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const amountMinor = toMinor(amount);
  const ready = Boolean(plan && method && reason.trim() && (method === "COMPLIMENTARY" || amountMinor));

  const label = (name: { ar: string; en: string }) => (arabic ? `${name.ar} - ${name.en}` : `${name.en} - ${name.ar}`);
  const selected = plans.data?.find((item) => item.key === plan) ?? null;
  const priceOf = (key: BillingPeriod) => selected?.prices?.[key.toLowerCase() as EnumValue<typeof SubscriptionPeriod>];

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t("grant.title")}</DialogTitle>
        <DialogDescription>{t("grant.hint", { name: row.platform!.name })}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t("grant.plan")}</legend>
          {plans.isPending ? (
            <Skeleton className="h-24 rounded-2xl" />
          ) : (
            <div className="grid gap-2" role="radiogroup" aria-label={t("grant.plan")}>
              {(plans.data ?? []).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="radio"
                  aria-checked={plan === item.key}
                  onClick={() => setPlan(item.key)}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-start text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                    plan === item.key ? "border-primary bg-secondary/50 font-medium" : "hover:bg-muted/50",
                  )}
                >
                  {label(item.name)}
                  {item.key === row.planKey && row.state !== "expired" && <span className="text-xs text-muted-foreground">{t("grant.current")}</span>}
                </button>
              ))}
            </div>
          )}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t("grant.period")}</legend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t("grant.period")}>
            {BILLING_PERIODS.map((key) => {
              const price = priceOf(key);
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={period === key}
                  onClick={() => setPeriod(key)}
                  className={cn(
                    "rounded-2xl border px-3 py-2.5 text-center text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                    period === key ? "border-primary bg-secondary/50 font-medium" : "hover:bg-muted/50",
                  )}
                >
                  <span className="block">{t(`period.${key}`)}</span>
                  {price !== undefined && <span className="mt-0.5 block text-xs tabular-nums text-muted-foreground">{money(price, "EGP")}</span>}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">{t("grant.note")}</p>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t("grant.method")}</legend>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("grant.method")}>
            {GRANT_METHODS.map((key) => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={method === key}
                onClick={() => setMethod(key)}
                className={cn(
                  "rounded-2xl border px-3 py-2.5 text-start text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  method === key ? "border-primary bg-secondary/50" : "hover:bg-muted/50",
                )}
              >
                <span className="block font-medium">{t(`grant.methods.${key}`)}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{t(`grant.methods.${key}Hint`)}</span>
              </button>
            ))}
          </div>
        </fieldset>

        {method === "OFFLINE" && (
          <Field>
            <FieldLabel htmlFor="grant-amount">{t("grant.amount")}</FieldLabel>
            <Input
              id="grant-amount"
              inputMode="decimal"
              dir="ltr"
              className="text-start"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder={priceOf(period) !== undefined ? String((priceOf(period) ?? 0) / 100) : "500"}
            />
          </Field>
        )}

        <Field>
          <FieldLabel htmlFor="grant-reason">{t("grant.reason")}</FieldLabel>
          <Textarea
            id="grant-reason"
            rows={2}
            maxLength={REASON_MAX}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t("grant.reasonPlaceholder")}
          />
        </Field>

        {(plans.error ?? grant.error) && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{(plans.error ?? grant.error)?.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={grant.isPending}>
          {common("cancel")}
        </Button>
        <Button
          disabled={!ready || grant.isPending}
          onClick={() =>
            plan &&
            method &&
            grant.mutate(
              {
                platform: row.platform!._id,
                plan,
                period,
                method,
                amountMinor: method === "OFFLINE" ? amountMinor : null,
                reason: reason.trim(),
              },
              { onSuccess: onClose },
            )
          }
        >
          {grant.isPending && <Spinner />}
          {t("grant.submit")}
        </Button>
      </DialogFooter>
    </>
  );
}
