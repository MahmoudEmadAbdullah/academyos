"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconArrowsShuffle, IconCurrencyDollar, IconLock, IconPercentage } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { toMinor, useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import type { Coupon, CouponKind } from "@/lib/types/commerce";

import type { SaveCouponInput } from "../../_hooks/use-coupons";
import { useOffers } from "../../_hooks/use-offers";
import { previewDiscount } from "./coupon-status";
import { COUPON_CODE_PATTERN } from "@academyos/constants";

const MAX_PERCENT = 95;

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const randomCode = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
};

const toDateInput = (iso: string | null | undefined) => {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const fromDateInput = (value: string, end: boolean) => {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  return (end ? new Date(year, month - 1, day, 23, 59, 59) : new Date(year, month - 1, day)).toISOString();
};

export function CouponDialog({
  open,
  initial,
  currency,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial: Coupon | null;
  currency: string | null;
  pending: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (input: SaveCouponInput) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {open && <CouponForm initial={initial} currency={currency} pending={pending} error={error} onSubmit={onSubmit} />}
      </DialogContent>
    </Dialog>
  );
}

function CouponForm({
  initial,
  currency,
  pending,
  error,
  onSubmit,
}: {
  initial: Coupon | null;
  currency: string | null;
  pending: boolean;
  error?: string | null;
  onSubmit: (input: SaveCouponInput) => void;
}) {
  const t = useTranslations("coupons");
  const format = useFormatter();
  const money = useMoneyFormat();
  const offers = useOffers();
  const locked = Boolean(initial && initial.usedCount > 0);

  const [code, setCode] = useState(initial?.code ?? "");
  const [kind, setKind] = useState<CouponKind>(initial?.kind ?? "PERCENT");
  const [value, setValue] = useState(initial ? String(initial.kind === "PERCENT" ? initial.value : initial.value / 100) : "");
  const [selected, setSelected] = useState<string[]>(() => initial?.offers.map((offer) => offer._id) ?? []);
  const [maxUses, setMaxUses] = useState(initial?.maxUses ? String(initial.maxUses) : "");
  const [startsAt, setStartsAt] = useState(toDateInput(initial?.startsAt));
  const [endsAt, setEndsAt] = useState(toDateInput(initial?.endsAt));
  const [active, setActive] = useState(initial?.active ?? true);

  const cleanCode = code.trim().toUpperCase();
  const amount = kind === "PERCENT" ? (/^\d+$/.test(value.trim()) ? Number(value) : null) : toMinor(value);
  const limit = maxUses.trim() ? Number(maxUses) : null;

  const codeOk = COUPON_CODE_PATTERN.test(cleanCode);
  const amountOk = amount !== null && amount >= 1 && (kind === "FIXED" || amount <= MAX_PERCENT);
  const limitOk = limit === null || (Number.isInteger(limit) && limit >= 1);
  const datesOk = !startsAt || !endsAt || startsAt <= endsAt;
  const valid = codeOk && amountOk && limitOk && datesOk;

  const sellable = (offers.data?.offers ?? []).filter((offer) => offer.active);
  const sample = sellable.find((offer) => selected.includes(offer._id)) ?? (selected.length ? null : sellable[0]);
  const discount = sample && amountOk && amount ? previewDiscount(kind, amount, sample.priceMinor) : null;

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid || amount === null) return;
        onSubmit({
          coupon: initial?._id,
          code: cleanCode,
          kind,
          value: amount,
          offers: selected,
          maxUses: limit,
          startsAt: fromDateInput(startsAt, false),
          endsAt: fromDateInput(endsAt, true),
          active,
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>{initial ? t("editTitle") : t("newTitle")}</DialogTitle>
      </DialogHeader>

      {locked && (
        <p className="flex items-start gap-2 rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground">
          <IconLock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {t("lockedHint")}
        </p>
      )}

      <Field>
        <FieldLabel htmlFor="coupon-code">{t("code")}</FieldLabel>
        <div className="flex gap-2">
          <Input
            id="coupon-code"
            dir="ltr"
            value={code}
            maxLength={24}
            required
            disabled={locked}
            placeholder="WELCOME20"
            autoComplete="off"
            spellCheck={false}
            className="font-mono text-base font-semibold uppercase tracking-wider"
            onChange={(event) => setCode(event.target.value.toUpperCase().replace(/\s+/g, ""))}
          />
          {!locked && (
            <Button type="button" variant="outline" onClick={() => setCode(randomCode())}>
              <IconArrowsShuffle data-icon="inline-start" />
              {t("generate")}
            </Button>
          )}
        </div>
        <FieldDescription className={cn(code && !codeOk && "text-destructive")}>{t("codeHint")}</FieldDescription>
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <p className="text-sm font-medium">{t("kind")}</p>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("kind")}>
            {(
              [
                ["PERCENT", IconPercentage, t("kindPercent")],
                ["FIXED", IconCurrencyDollar, t("kindFixed")],
              ] as const
            ).map(([option, Icon, label]) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={kind === option}
                disabled={locked}
                onClick={() => {
                  setKind(option);
                  setValue("");
                }}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors hover:border-primary/40 disabled:pointer-events-none disabled:opacity-60",
                  kind === option && "border-primary bg-primary/5 ring-1 ring-primary",
                )}
              >
                <Icon className={cn("size-5", kind === option ? "text-primary" : "text-muted-foreground")} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <Field>
          <FieldLabel htmlFor="coupon-value">{t("value")}</FieldLabel>
          <div className="relative" dir="ltr">
            <Input
              id="coupon-value"
              inputMode="decimal"
              dir="ltr"
              value={value}
              required
              disabled={locked}
              placeholder={kind === "PERCENT" ? "20" : "50"}
              className="pe-14 text-start text-base font-medium tabular-nums"
              onChange={(event) => setValue(event.target.value)}
            />
            <span className="pointer-events-none absolute inset-y-0 end-3 grid place-items-center text-xs font-medium text-muted-foreground">
              {kind === "PERCENT" ? "%" : (currency ?? "—")}
            </span>
          </div>
        </Field>
      </div>

      {value && !amountOk && (
        <p className="text-xs text-destructive">{kind === "PERCENT" ? t("percentRange", { max: MAX_PERCENT }) : t("valueInvalid")}</p>
      )}

      {sample && amountOk && (
        <p
          className={cn(
            "rounded-xl border p-3 text-sm",
            discount ? "border-success/30 bg-success/[0.06] text-foreground" : "border-warning/40 bg-warning/[0.06]",
          )}
        >
          {discount
            ? t("preview", {
                offer: sample.title,
                price: money(sample.priceMinor, currency),
                after: money(sample.priceMinor - discount, currency),
              })
            : t("previewTooBig", { offer: sample.title, price: money(sample.priceMinor, currency) })}
        </p>
      )}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("offers")}</legend>
        <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border p-2">
          {offers.isPending && <p className="p-1 text-sm text-muted-foreground">{t("loadingOffers")}</p>}
          {offers.data?.offers.length === 0 && <p className="p-1 text-sm text-muted-foreground">{t("noOffers")}</p>}
          {offers.data?.offers.map((offer) => (
            <label key={offer._id} className="flex items-center gap-2 rounded-md p-1.5 text-sm hover:bg-muted/50">
              <Checkbox
                checked={selected.includes(offer._id)}
                onCheckedChange={(next) =>
                  setSelected((list) => (next ? [...list, offer._id] : list.filter((id) => id !== offer._id)))
                }
              />
              <span className="min-w-0 flex-1 truncate">{offer.title}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{money(offer.priceMinor, currency)}</span>
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {selected.length ? t("offersSelected", { count: selected.length }) : t("offersAll")}
        </p>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field>
          <FieldLabel htmlFor="coupon-max">{t("maxUses")}</FieldLabel>
          <Input
            id="coupon-max"
            type="number"
            min={1}
            dir="ltr"
            value={maxUses}
            placeholder={t("unlimited")}
            onChange={(event) => setMaxUses(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="coupon-start">{t("startsAt")}</FieldLabel>
          <Input id="coupon-start" type="date" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="coupon-end">{t("endsAt")}</FieldLabel>
          <Input id="coupon-end" type="date" value={endsAt} min={startsAt || undefined} onChange={(event) => setEndsAt(event.target.value)} />
        </Field>
      </div>
      <p className={cn("-mt-1 text-xs text-muted-foreground", !datesOk && "text-destructive")}>
        {datesOk
          ? initial && initial.usedCount > 0
            ? t("limitsHintUsed", { used: format.number(initial.usedCount) })
            : t("limitsHint")
          : t("datesInvalid")}
      </p>

      <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
        <span className="space-y-0.5">
          <span className="block text-sm font-medium">{t("activeField")}</span>
          <span className="block text-xs text-muted-foreground">{t("activeHint")}</span>
        </span>
        <Switch checked={active} onCheckedChange={setActive} />
      </label>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>{t("cancel")}</DialogClose>
        <Button type="submit" disabled={pending || !valid}>
          {pending && <Spinner data-icon="inline-start" />}
          {initial ? t("save") : t("create")}
        </Button>
      </DialogFooter>
    </form>
  );
}
