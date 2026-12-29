"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { toMinor } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { type Plan, usePlanActions } from "../_hooks/use-plans";
import { PLAN_KEY_PATTERN } from "@academyos/constants";

const PERIODS = ["monthly", "quarterly", "yearly"] as const;

export function CreatePlanDialog({ open, plans, onClose }: { open: boolean; plans: Plan[]; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">{open && <Body plans={plans} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ plans, onClose }: { plans: Plan[]; onClose: () => void }) {
  const t = useTranslations("plans.create");
  const labels = useTranslations("plans");
  const common = useTranslations("common");
  const { create } = usePlanActions();

  const paid = plans.filter((plan) => plan.kind === "PAID");
  const [key, setKey] = useState("");
  const [name, setName] = useState({ ar: "", en: "" });
  const [copyFrom, setCopyFrom] = useState(paid[0]?.key ?? plans[0]?.key ?? "");
  const [prices, setPrices] = useState<Record<(typeof PERIODS)[number], string>>({ monthly: "", quarterly: "", yearly: "" });

  const keyValid = PLAN_KEY_PATTERN.test(key);
  const taken = plans.some((plan) => plan.key === key);
  const parsed = PERIODS.map((period) => toMinor(prices[period]));
  const valid = keyValid && !taken && Boolean(name.ar.trim() && name.en.trim()) && Boolean(copyFrom) && parsed.every((price) => price !== null);

  const submit = () => {
    if (!valid) return;
    create.mutate(
      { key, name: { ar: name.ar.trim(), en: name.en.trim() }, copyFrom, prices: { monthly: parsed[0]!, quarterly: parsed[1]!, yearly: parsed[2]! } },
      { onSuccess: onClose },
    );
  };

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t("title")}</DialogTitle>
        <DialogDescription>{t("hint")}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <Field>
          <FieldLabel htmlFor="new-plan-key">{t("key")}</FieldLabel>
          <Input
            id="new-plan-key"
            dir="ltr"
            autoFocus
            value={key}
            maxLength={40}
            placeholder="pro"
            aria-invalid={key.length > 0 && (!keyValid || taken)}
            onChange={(event) => setKey(event.target.value.toLowerCase().trim())}
          />
          <p className={key.length > 0 && (!keyValid || taken) ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{taken ? t("keyTaken") : t("keyHint")}</p>
        </Field>

        <Field>
          <FieldLabel htmlFor="new-plan-name-ar">{t("name")}</FieldLabel>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input id="new-plan-name-ar" value={name.ar} maxLength={80} placeholder={t("nameAr")} aria-label={t("nameAr")} onChange={(event) => setName({ ...name, ar: event.target.value })} />
            <Input dir="ltr" value={name.en} maxLength={80} placeholder={t("nameEn")} aria-label={t("nameEn")} onChange={(event) => setName({ ...name, en: event.target.value })} />
          </div>
        </Field>

        <Field>
          <FieldLabel htmlFor="new-plan-source">{t("copyFrom")}</FieldLabel>
          <NativeSelect id="new-plan-source" value={copyFrom} onChange={(event) => setCopyFrom(event.target.value)}>
            {plans.map((plan) => (
              <option key={plan.key} value={plan.key}>
                {plan.name.ar} - {plan.name.en}
              </option>
            ))}
          </NativeSelect>
          <p className="text-xs text-muted-foreground">{t("copyHint")}</p>
        </Field>

        <Field>
          <FieldLabel>{t("prices")}</FieldLabel>
          <div className="grid gap-2 sm:grid-cols-3">
            {PERIODS.map((period) => (
              <label key={period} className="space-y-1 text-xs text-muted-foreground">
                <span className="block">{labels(`period.${period}`)}</span>
                <Input inputMode="decimal" dir="ltr" value={prices[period]} onChange={(event) => setPrices({ ...prices, [period]: event.target.value })} className="text-sm text-foreground" />
              </label>
            ))}
          </div>
        </Field>

        {create.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{create.error.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={create.isPending}>
          {common("cancel")}
        </Button>
        <Button onClick={submit} disabled={!valid || create.isPending}>
          {create.isPending && <Spinner />}
          {t("submit")}
        </Button>
      </DialogFooter>
    </>
  );
}
