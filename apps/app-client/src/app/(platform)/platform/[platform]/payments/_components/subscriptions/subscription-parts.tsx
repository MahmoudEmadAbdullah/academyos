"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconChevronDown, IconPencil, IconPlayerPause, IconPlayerPlay, IconX } from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { toMinor, useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { type StudentSubscription, type SubscriptionState, SUBSCRIPTION_LIMITS, useSubscriptionActions } from "../../_hooks/use-subscriptions";

const STATE_TONE: Record<SubscriptionState, "success" | "warning" | "destructive" | "muted" | "default"> = {
  active: "success",
  grace: "warning",
  overdue: "destructive",
  frozen: "default",
  scheduled: "default",
  ended: "muted",
  cancelled: "muted",
};

export function SubscriptionStateBadge({ state }: { state: SubscriptionState }) {
  const t = useTranslations("subscriptions.state");
  return <Badge variant={STATE_TONE[state]}>{t(state)}</Badge>;
}

export function useSubscriptionSummary() {
  const t = useTranslations("subscriptions");
  const money = useMoneyFormat();
  return (row: StudentSubscription) => {
    if (row.kind === "online") return t("kind.online");
    if (row.kind === "grant") return t("kind.grant");
    const billing = row.billing ? t(`billing.${row.billing}`) : "";
    const price =
      row.billing === "MONTHLY"
        ? t("perMonth", { amount: money(row.priceMinor, row.currency) })
        : row.billing === "ONCE" || row.billing === "FOREVER"
          ? money(row.priceMinor, row.currency)
          : null;
    return [billing, price, row.discountPercent ? t("discountPercent", { percent: row.discountPercent }) : null].filter(Boolean).join(t("sep"));
  };
}

export function useAccessLine() {
  const t = useTranslations("subscriptions");
  const format = useFormatter();
  return (row: StudentSubscription) => {
    if (row.state === "cancelled") return t("access.cancelled");
    if (row.state === "frozen") return t("access.frozen");
    if (!row.accessUntil) return row.kind === "group" ? t("access.group") : t("access.open");
    const date = format.dateTime(new Date(row.accessUntil), { day: "numeric", month: "long", year: "numeric" });
    return new Date(row.accessUntil) <= new Date() ? t("access.closedOn", { date }) : t("access.until", { date });
  };
}

export function SubscriptionCard({ row, manage, statement = false }: { row: StudentSubscription; manage: boolean; statement?: boolean }) {
  const t = useTranslations("subscriptions");
  const format = useFormatter();
  const money = useMoneyFormat();
  const summary = useSubscriptionSummary();
  const access = useAccessLine();
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<"freeze" | "cancel" | "edit" | null>(null);
  const actions = useSubscriptionActions();
  const editable = manage && (row.kind === "custom" || row.kind === "group") && row.state !== "cancelled";
  const freezable = editable && (row.billing === "MONTHLY" || row.billing === "GROUP");
  const upcomingFreeze = row.freezes.some((freeze) => freeze.until >= new Date().toISOString().slice(0, 7));
  const charges = row.charges ?? [];

  return (
    <li className={cn("rounded-2xl border bg-card", row.state === "overdue" && "border-destructive/30", row.state === "cancelled" && "opacity-70")}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <div className="min-w-0 flex-1 basis-60 space-y-0.5">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            <span className="min-w-0 truncate">{row.title}</span>
            <SubscriptionStateBadge state={row.state} />
          </p>
          <p className="text-xs text-muted-foreground">{summary(row)}</p>
          <p className="text-xs text-muted-foreground">{access(row)}</p>
          {row.freezes.length ? (
            <p className="text-xs text-primary">
              {row.freezes.map((freeze) => t("frozenRange", { from: month(format, freeze.from), until: month(format, freeze.until) })).join(t("sep"))}
            </p>
          ) : null}
          {row.cancelReason ? <p className="text-xs text-muted-foreground">{t("cancelledBecause", { reason: row.cancelReason })}</p> : null}
        </div>
        {row.dueMinor ? (
          <div className="text-end text-sm">
            <p className="text-xs text-muted-foreground">{t("due")}</p>
            <p className="font-semibold tabular-nums text-destructive">{money(row.dueMinor, row.currency)}</p>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-1">
          {editable ? (
            <Button size="icon-sm" variant="ghost" aria-label={t("edit")} title={t("edit")} onClick={() => setDialog("edit")}>
              <IconPencil />
            </Button>
          ) : null}
          {freezable ? (
            upcomingFreeze ? (
              <Button size="sm" variant="ghost" disabled={actions.unfreeze.isPending} onClick={() => actions.unfreeze.mutate(row._id)}>
                <IconPlayerPlay data-icon="inline-start" />
                {t("unfreeze")}
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => setDialog("freeze")}>
                <IconPlayerPause data-icon="inline-start" />
                {t("freeze")}
              </Button>
            )
          ) : null}
          {editable ? (
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDialog("cancel")}>
              <IconX data-icon="inline-start" />
              {t("cancel")}
            </Button>
          ) : null}
          {statement && charges.length ? (
            <Button size="sm" variant="outline" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
              {t("statement")}
              <IconChevronDown data-icon="inline-end" className={cn("transition-transform", open && "rotate-180")} />
            </Button>
          ) : null}
        </div>
      </div>

      {open ? (
        <ul className="divide-y border-t bg-muted/20 text-sm">
          {charges.map((charge) => (
            <li key={charge._id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
              <span className="min-w-0 flex-1 basis-40">
                {charge.dueOn
                  ? t("installmentOn", { date: format.dateTime(new Date(`${charge.dueOn}T12:00:00Z`), { day: "numeric", month: "long", timeZone: "UTC" }) })
                  : charge.sessionAt
                    ? t("sessionOn", { date: format.dateTime(new Date(charge.sessionAt), { day: "numeric", month: "long" }) })
                    : charge.month
                      ? month(format, charge.month)
                      : "—"}
                {charge.course && row.kind === "group" ? <span className="text-muted-foreground"> — {charge.course.name}</span> : null}
              </span>
              <span className="tabular-nums">{money(charge.amountMinor - charge.discountMinor, charge.currency)}</span>
              {charge.discountMinor ? <span className="text-xs text-muted-foreground">{t("discounted", { reason: charge.discountReason ?? "" })}</span> : null}
              <Badge variant={charge.state === "paid" ? "success" : charge.state === "waived" ? "muted" : charge.state === "partial" ? "warning" : "destructive"}>
                {t(`chargeState.${charge.state}`)}
              </Badge>
            </li>
          ))}
        </ul>
      ) : null}

      {dialog === "freeze" ? <FreezeDialog row={row} onClose={() => setDialog(null)} /> : null}
      {dialog === "cancel" ? <CancelDialog row={row} onClose={() => setDialog(null)} /> : null}
      {dialog === "edit" ? <EditDialog row={row} onClose={() => setDialog(null)} /> : null}
    </li>
  );
}

const month = (format: ReturnType<typeof useFormatter>, value: string) =>
  format.dateTime(new Date(`${value}-15T12:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" });

const thisMonth = () => new Date().toISOString().slice(0, 7);
const addMonths = (value: string, count: number) => {
  const [year, mon] = value.split("-").map(Number);
  return new Date(Date.UTC(year, mon - 1 + count, 1)).toISOString().slice(0, 7);
};

function FreezeDialog({ row, onClose }: { row: StudentSubscription; onClose: () => void }) {
  const t = useTranslations("subscriptions.freezeDialog");
  const actions = useSubscriptionActions();
  const [from, setFrom] = useState(addMonths(thisMonth(), 1));
  const [until, setUntil] = useState(addMonths(thisMonth(), 1));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    setError(null);
    if (!reason.trim()) return setError(t("errors.reason"));
    if (until < from) return setError(t("errors.range"));
    actions.freeze.mutate({ id: row._id, from, until, reason: reason.trim() }, { onSuccess: onClose, onError: (failure) => setError(failure.message) });
  };
  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title", { name: row.title })}</DialogTitle>
          <DialogDescription>{t("hint", { max: SUBSCRIPTION_LIMITS.freezeMonths })}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="freeze-from">{t("from")}</FieldLabel>
            <Input id="freeze-from" type="month" min={thisMonth()} value={from} onChange={(event) => setFrom(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="freeze-until">{t("until")}</FieldLabel>
            <Input id="freeze-until" type="month" min={from} value={until} onChange={(event) => setUntil(event.target.value)} />
          </Field>
          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="freeze-reason">{t("reason")}</FieldLabel>
            <Input id="freeze-reason" value={reason} maxLength={SUBSCRIPTION_LIMITS.reason} onChange={(event) => setReason(event.target.value)} />
          </Field>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
          <Button onClick={submit} disabled={actions.freeze.isPending}>
            {actions.freeze.isPending ? <Spinner data-icon="inline-start" /> : null}
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CancelDialog({ row, onClose }: { row: StudentSubscription; onClose: () => void }) {
  const t = useTranslations("subscriptions.cancelDialog");
  const actions = useSubscriptionActions();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    setError(null);
    if (!reason.trim()) return setError(t("errors.reason"));
    actions.cancel.mutate({ id: row._id, reason: reason.trim() }, { onSuccess: onClose, onError: (failure) => setError(failure.message) });
  };
  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title", { name: row.title })}</DialogTitle>
          <DialogDescription>{row.kind === "group" ? t("hintGroup") : t("hint")}</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="cancel-reason">{t("reason")}</FieldLabel>
          <Input id="cancel-reason" value={reason} maxLength={SUBSCRIPTION_LIMITS.reason} onChange={(event) => setReason(event.target.value)} />
        </Field>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
          <Button variant="destructive" onClick={submit} disabled={actions.cancel.isPending}>
            {actions.cancel.isPending ? <Spinner data-icon="inline-start" /> : null}
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditDialog({ row, onClose }: { row: StudentSubscription; onClose: () => void }) {
  const t = useTranslations("subscriptions.editDialog");
  const actions = useSubscriptionActions();
  const [title, setTitle] = useState(row.title);
  const [price, setPrice] = useState(String(row.priceMinor / 100));
  const [percent, setPercent] = useState(String(row.discountPercent));
  const [reason, setReason] = useState(row.discountReason ?? "");
  const [endsOn, setEndsOn] = useState(row.endsOn ?? "");
  const [error, setError] = useState<string | null>(null);
  const datable = row.billing === "ONCE" || row.billing === "FREE" || row.billing === "MONTHLY";
  const discountable = row.billing !== "FREE";

  const submit = () => {
    setError(null);
    const discount = Number(percent || 0);
    if (!Number.isInteger(discount) || discount < 0 || discount > 100) return setError(t("errors.percent"));
    if (discount > 0 && !reason.trim()) return setError(t("errors.reason"));
    const priceMinor = row.billing === "MONTHLY" ? toMinor(price) : null;
    if (row.billing === "MONTHLY" && !priceMinor) return setError(t("errors.price"));
    if (row.billing === "ONCE" && !endsOn) return setError(t("errors.endsOn"));
    actions.update.mutate(
      {
        id: row._id,
        title: title.trim(),
        ...(discountable ? { discountPercent: discount, discountReason: reason.trim() || null } : {}),
        ...(priceMinor ? { priceMinor } : {}),
        ...(datable ? { setEndsOn: true, endsOn: endsOn || null } : {}),
      },
      { onSuccess: onClose, onError: (failure) => setError(failure.message) },
    );
  };

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("hint")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Field>
            <FieldLabel htmlFor="sub-edit-title">{t("name")}</FieldLabel>
            <Input id="sub-edit-title" value={title} maxLength={SUBSCRIPTION_LIMITS.title} onChange={(event) => setTitle(event.target.value)} />
          </Field>
          {row.billing === "MONTHLY" ? (
            <Field>
              <FieldLabel htmlFor="sub-edit-price">{t("price")}</FieldLabel>
              <Input id="sub-edit-price" inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} className="tabular-nums" />
            </Field>
          ) : null}
          {discountable ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[7rem_1fr]">
              <Field>
                <FieldLabel htmlFor="sub-edit-percent">{t("percent")}</FieldLabel>
                <Input id="sub-edit-percent" inputMode="numeric" value={percent} onChange={(event) => setPercent(event.target.value)} className="tabular-nums" />
              </Field>
              <Field>
                <FieldLabel htmlFor="sub-edit-reason">{t("reason")}</FieldLabel>
                <Input id="sub-edit-reason" value={reason} maxLength={SUBSCRIPTION_LIMITS.reason} onChange={(event) => setReason(event.target.value)} />
              </Field>
            </div>
          ) : null}
          {datable ? (
            <Field>
              <FieldLabel htmlFor="sub-edit-ends">{t("endsOn")}</FieldLabel>
              <Input id="sub-edit-ends" type="date" value={endsOn} onChange={(event) => setEndsOn(event.target.value)} />
              {row.billing !== "ONCE" ? <FieldDescription>{t("endsOnHint")}</FieldDescription> : null}
            </Field>
          ) : null}
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
          <Button onClick={submit} disabled={actions.update.isPending}>
            {actions.update.isPending ? <Spinner data-icon="inline-start" /> : null}
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
