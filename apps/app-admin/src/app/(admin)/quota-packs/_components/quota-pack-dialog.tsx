"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle } from "@easy-edu/icons";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { toMinor, useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { type QuotaPack, useSaveQuotaPack } from "../_hooks/use-quota-packs";

const UNIT: Record<string, { ar: string; en: string }> = {
  atlas_credits: { ar: "كريدت أطلس", en: "Atlas credits" },
  ai_essay_grading: { ar: "تصحيح مقالي", en: "essay gradings" },
};

export function defaultPackName(entitlement: string, amount: number): { ar: string; en: string } | null {
  const unit = UNIT[entitlement];
  if (!unit || !Number.isInteger(amount) || amount < 1) return null;
  const count = new Intl.NumberFormat("en").format(amount);
  return { ar: `${count} ${unit.ar}`, en: `${count} ${unit.en}` };
}

export function QuotaPackDialog({ target, onClose }: { target: QuotaPack | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">{target && <Body key={target.key} target={target} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ target, onClose }: { target: QuotaPack; onClose: () => void }) {
  const t = useTranslations("quotaPacks.form");
  const common = useTranslations("common");
  const money = useMoneyFormat();
  const save = useSaveQuotaPack();

  const [amount, setAmount] = useState(String(target.amount));
  const [price, setPrice] = useState(String(target.priceMinor / 100));
  const [nameAr, setNameAr] = useState(target.name.ar);
  const [nameEn, setNameEn] = useState(target.name.en);

  const parsedAmount = Number(amount);
  const amountValid = Number.isInteger(parsedAmount) && parsedAmount >= 1;
  const priceMinor = toMinor(price);
  const valid = amountValid && priceMinor !== null && priceMinor >= 1 && nameAr.trim() !== "" && nameEn.trim() !== "";

  const changeAmount = (value: string) => {
    const before = defaultPackName(target.entitlement, Number(amount));
    const after = defaultPackName(target.entitlement, Number(value));
    if (after && before) {
      if (nameAr === before.ar) setNameAr(after.ar);
      if (nameEn === before.en) setNameEn(after.en);
    }
    setAmount(value);
  };

  const submit = () => {
    if (!valid || priceMinor === null) return;
    save.mutate(
      {
        key: target.key,
        entitlement: target.entitlement,
        name: { ar: nameAr.trim(), en: nameEn.trim() },
        amount: parsedAmount,
        priceMinor,
        active: target.active,
      },
      { onSuccess: onClose },
    );
  };

  const per = parsedAmount >= 1000 ? 1000 : 1;
  const rate = amountValid && priceMinor ? money(Math.round((priceMinor / parsedAmount) * per), "EGP") : null;

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t("title")}</DialogTitle>
        <DialogDescription>{t("hint")}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="pack-amount">{t("amount")}</FieldLabel>
            <Input
              id="pack-amount"
              dir="ltr"
              inputMode="numeric"
              autoFocus
              value={amount}
              aria-invalid={!amountValid}
              onChange={(event) => changeAmount(event.target.value.replace(/[^\d]/g, ""))}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="pack-price">{t("price")}</FieldLabel>
            <Input
              id="pack-price"
              dir="ltr"
              inputMode="decimal"
              value={price}
              aria-invalid={priceMinor === null || priceMinor < 1}
              onChange={(event) => setPrice(event.target.value)}
            />
          </Field>
        </div>
        {rate && (
          <p className="rounded-xl bg-muted/60 px-3.5 py-2.5 text-sm text-muted-foreground">
            {t("rate", { price: rate, per: new Intl.NumberFormat("en").format(per) })}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="pack-name-ar">{t("nameAr")}</FieldLabel>
            <Input id="pack-name-ar" value={nameAr} maxLength={80} onChange={(event) => setNameAr(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="pack-name-en">{t("nameEn")}</FieldLabel>
            <Input id="pack-name-en" dir="ltr" value={nameEn} maxLength={80} onChange={(event) => setNameEn(event.target.value)} />
          </Field>
        </div>
        <p className="text-xs text-muted-foreground">{t("nameHint")}</p>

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
          {t("save")}
        </Button>
      </DialogFooter>
    </>
  );
}
