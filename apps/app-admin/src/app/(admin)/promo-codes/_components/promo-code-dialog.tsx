"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconLock } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { toMinor } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { usePlans } from "../../plans/_hooks/use-plans";
import { PROMO_CODE_PATTERN, PROMO_MAX_PERCENT, PROMO_PERIODS, type PromoCode, type PromoKind, type PromoPeriod, usePromoCodeActions } from "../_hooks/use-promo-codes";

const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : null);

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item]);

export function PromoCodeDialog({ open, target, onClose }: { open: boolean; target: PromoCode | null; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-xl">{open && <Body key={target?._id ?? "new"} target={target} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ target, onClose }: { target: PromoCode | null; onClose: () => void }) {
  const t = useTranslations("promoCodes.form");
  const labels = useTranslations("promoCodes");
  const common = useTranslations("common");
  const { save } = usePromoCodeActions();
  const plans = usePlans();
  const paid = (plans.data?.plans ?? []).filter((plan) => plan.kind === "PAID");

  const locked = Boolean(target?.locked);
  const [code, setCode] = useState(target?.code ?? "");
  const [description, setDescription] = useState(target?.description ?? "");
  const [kind, setKind] = useState<PromoKind>(target?.kind ?? "PERCENT");
  const [value, setValue] = useState(target ? String(target.kind === "FIXED" ? target.value / 100 : target.value) : "");
  const [planKeys, setPlanKeys] = useState<string[]>(target?.plans ?? []);
  const [periods, setPeriods] = useState<PromoPeriod[]>(target?.periods ?? []);
  const [maxUses, setMaxUses] = useState(target?.maxUses != null ? String(target.maxUses) : "");
  const [startsAt, setStartsAt] = useState(toLocalInput(target?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(toLocalInput(target?.endsAt ?? null));

  const codeValid = PROMO_CODE_PATTERN.test(code);
  const percent = Number(value);
  const parsedValue = kind === "PERCENT" ? (Number.isInteger(percent) && percent >= 1 && percent <= PROMO_MAX_PERCENT ? percent : null) : toMinor(value);
  const uses = maxUses.trim() === "" ? null : Number(maxUses);
  const usesValid = uses === null || (Number.isInteger(uses) && uses >= Math.max(1, target?.usedCount ?? 0));
  const datesValid = !startsAt || !endsAt || new Date(endsAt).getTime() > new Date(startsAt).getTime();
  const valid = codeValid && parsedValue !== null && usesValid && datesValid;

  const submit = () => {
    if (!valid || parsedValue === null) return;
    save.mutate(
      {
        id: target?._id,
        code,
        description: description.trim(),
        kind,
        value: parsedValue,
        plans: planKeys,
        periods,
        maxUses: uses,
        startsAt: fromLocalInput(startsAt),
        endsAt: fromLocalInput(endsAt),
      },
      { onSuccess: onClose },
    );
  };

  const chip = "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors has-[[data-checked]]:border-primary has-[[data-checked]]:bg-primary/5";

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t(target ? "editTitle" : "createTitle")}</DialogTitle>
        <DialogDescription>{t("hint")}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        {locked && (
          <Alert>
            <IconLock />
            <AlertDescription>{t("lockedHint", { count: target?.usedCount ?? 0 })}</AlertDescription>
          </Alert>
        )}

        <Field>
          <FieldLabel htmlFor="promo-code">{t("code")}</FieldLabel>
          <Input
            id="promo-code"
            dir="ltr"
            autoFocus={!target}
            disabled={locked}
            value={code}
            maxLength={24}
            placeholder="WELCOME10"
            className="font-mono tracking-wider"
            aria-invalid={code.length > 0 && !codeValid}
            onChange={(event) => setCode(event.target.value.toUpperCase().replace(/\s/g, ""))}
          />
          <p className={code.length > 0 && !codeValid ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{t("codeHint")}</p>
        </Field>

        <Field>
          <FieldLabel htmlFor="promo-description">{t("description")}</FieldLabel>
          <Input id="promo-description" value={description} maxLength={200} placeholder={t("descriptionPlaceholder")} onChange={(event) => setDescription(event.target.value)} />
          <p className="text-xs text-muted-foreground">{t("descriptionHint")}</p>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="promo-kind">{t("kind")}</FieldLabel>
            <NativeSelect
              id="promo-kind"
              value={kind}
              disabled={locked}
              onChange={(event) => {
                setKind(event.target.value as PromoKind);
                setValue("");
              }}
            >
              <option value="PERCENT">{labels("kind.PERCENT")}</option>
              <option value="FIXED">{labels("kind.FIXED")}</option>
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="promo-value">{t(kind === "PERCENT" ? "valuePercent" : "valueFixed")}</FieldLabel>
            <Input
              id="promo-value"
              dir="ltr"
              inputMode="decimal"
              disabled={locked}
              value={value}
              aria-invalid={value.length > 0 && parsedValue === null}
              onChange={(event) => setValue(event.target.value)}
            />
            <p className={value.length > 0 && parsedValue === null ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              {kind === "PERCENT" ? t("percentHint", { max: PROMO_MAX_PERCENT }) : t("fixedHint")}
            </p>
          </Field>
        </div>

        <Field>
          <FieldLabel>{t("plans")}</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {paid.map((plan) => (
              <label key={plan.key} className={chip}>
                <Checkbox checked={planKeys.includes(plan.key)} onCheckedChange={() => setPlanKeys(toggle(planKeys, plan.key))} />
                {plan.name.ar} - {plan.name.en}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t("plansHint")}</p>
        </Field>

        <Field>
          <FieldLabel>{t("periods")}</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {PROMO_PERIODS.map((period) => (
              <label key={period} className={chip}>
                <Checkbox checked={periods.includes(period)} onCheckedChange={() => setPeriods(toggle(periods, period))} />
                {labels(`period.${period}`)}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t("periodsHint")}</p>
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="promo-max-uses">{t("maxUses")}</FieldLabel>
            <Input id="promo-max-uses" dir="ltr" inputMode="numeric" value={maxUses} placeholder="∞" aria-invalid={!usesValid} onChange={(event) => setMaxUses(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="promo-starts">{t("startsAt")}</FieldLabel>
            <Input id="promo-starts" type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="promo-ends">{t("endsAt")}</FieldLabel>
            <Input id="promo-ends" type="datetime-local" value={endsAt} aria-invalid={!datesValid} onChange={(event) => setEndsAt(event.target.value)} />
          </Field>
        </div>
        <p className={!usesValid || !datesValid ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
          {!datesValid ? t("datesInvalid") : !usesValid ? t("maxUsesInvalid", { count: target?.usedCount ?? 0 }) : t("limitsHint")}
        </p>

        {save.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{save.error.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={save.isPending}>
          {common("cancel")}
        </Button>
        <Button onClick={submit} disabled={!valid || save.isPending}>
          {save.isPending && <Spinner />}
          {t(target ? "save" : "create")}
        </Button>
      </DialogFooter>
    </>
  );
}
