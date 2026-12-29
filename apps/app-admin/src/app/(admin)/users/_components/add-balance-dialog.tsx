"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertCircle, IconArrowLeft, IconPlus } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { toMinor, useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { type ListedUser, useAddBalance } from "../_hooks/use-users";

const CURRENCY = "EGP";
const MAX_MINOR = 100_000 * 100;
const QUICK = [50, 100, 200, 500];

export function AddBalanceDialog({ user, onClose }: { user: ListedUser | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(user)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">{user && <Body key={user._id} user={user} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ user, onClose }: { user: ListedUser; onClose: () => void }) {
  const t = useTranslations("users.balance");
  const common = useTranslations("common");
  const format = useFormatter();
  const money = useMoneyFormat();
  const add = useAddBalance();

  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const current = user.balanceMinor ?? 0;
  const minor = toMinor(amount);
  const tooMuch = minor !== null && minor > MAX_MINOR;
  const valid = minor !== null && !tooMuch;

  const submit = () => {
    if (!valid) return;
    add.mutate({ user: user._id, amountMinor: minor, note: note.trim() || t("defaultNote") }, { onSuccess: onClose });
  };

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t("title")}</DialogTitle>
        <DialogDescription>
          {user.fullname}
          {" · "}
          <LtrText numeric={!user.email}>{user.email ?? user.phone ?? ""}</LtrText>
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border bg-muted/40 p-4">
            <dt className="text-xs text-muted-foreground">{t("current")}</dt>
            <dd className="mt-1 text-lg font-bold tabular-nums">{money(current, CURRENCY)}</dd>
          </div>
          <div className="rounded-2xl border border-dashed border-primary/40 bg-secondary/40 p-4">
            <dt className="text-xs text-muted-foreground">{t("after")}</dt>
            <dd className="mt-1 flex items-center gap-2 text-lg font-bold tabular-nums text-primary">
              {money(current + (valid ? minor : 0), CURRENCY)}
              {valid && <IconArrowLeft className="size-4 text-muted-foreground ltr:rotate-180" aria-hidden="true" />}
            </dd>
          </div>
        </dl>

        <Field>
          <FieldLabel htmlFor="balance-amount">{t("amount")}</FieldLabel>
          <Input
            id="balance-amount"
            inputMode="decimal"
            dir="ltr"
            autoFocus
            value={amount}
            aria-invalid={tooMuch}
            onChange={(event) => setAmount(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && submit()}
          />
          <p className={tooMuch ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{t("max", { amount: money(MAX_MINOR, CURRENCY) })}</p>
          <div className="flex flex-wrap gap-2">
            {QUICK.map((step) => (
              <Button key={step} type="button" size="sm" variant="outline" onClick={() => setAmount(String(((minor ?? 0) + step * 100) / 100))}>
                <LtrText numeric>+{format.number(step)}</LtrText>
              </Button>
            ))}
          </div>
        </Field>

        <Field>
          <FieldLabel htmlFor="balance-note">{t("note")}</FieldLabel>
          <Textarea id="balance-note" rows={3} value={note} maxLength={300} placeholder={t("notePlaceholder")} onChange={(event) => setNote(event.target.value)} />
          <p className="text-xs text-muted-foreground">{t("noteHint")}</p>
        </Field>

        {add.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{add.error.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={add.isPending}>
          {common("cancel")}
        </Button>
        <Button onClick={submit} disabled={!valid || add.isPending}>
          {add.isPending ? <Spinner /> : <IconPlus data-icon="inline-start" />}
          {valid ? t("submit", { amount: money(minor, CURRENCY) }) : t("submitEmpty")}
        </Button>
      </DialogFooter>
    </>
  );
}
