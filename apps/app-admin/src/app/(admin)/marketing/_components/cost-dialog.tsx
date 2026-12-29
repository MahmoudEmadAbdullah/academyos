"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle } from "@easy-edu/icons";

import { cairoToday } from "@/components/custom/date-range-filter";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { toMinor } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { type Link, useAddCost } from "../_hooks/use-marketing";

export function CostDialog({ open, campaignId, links, onClose }: { open: boolean; campaignId: string; links: Link[]; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">{open && <Body campaignId={campaignId} links={links} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ campaignId, links, onClose }: { campaignId: string; links: Link[]; onClose: () => void }) {
  const t = useTranslations("marketing.costForm");
  const common = useTranslations("common");
  const add = useAddCost();
  const today = cairoToday();
  const [link, setLink] = useState("");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const amountMinor = toMinor(amount);
  const valid = Boolean(from && to && to >= from && amountMinor && amountMinor > 0);

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t("title")}</DialogTitle>
        <DialogDescription>{t("hint")}</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <Field>
          <FieldLabel htmlFor="cost-link">{t("target")}</FieldLabel>
          <NativeSelect id="cost-link" value={link} onChange={(event) => setLink(event.target.value)}>
            <option value="">{t("wholeCampaign")}</option>
            {links.map((item) => (
              <option key={item._id} value={item._id}>
                {item.title || item.slug}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="cost-from">{t("from")}</FieldLabel>
            <Input id="cost-from" type="date" dir="ltr" value={from} max={today} onChange={(event) => setFrom(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="cost-to">{t("to")}</FieldLabel>
            <Input id="cost-to" type="date" dir="ltr" value={to} min={from} onChange={(event) => setTo(event.target.value)} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="cost-amount">{t("amount")}</FieldLabel>
          <Input id="cost-amount" inputMode="decimal" dir="ltr" value={amount} placeholder="1500" onChange={(event) => setAmount(event.target.value)} />
          <p className="text-xs text-muted-foreground">{t("amountHint")}</p>
        </Field>
        <Field>
          <FieldLabel htmlFor="cost-note">{t("note")}</FieldLabel>
          <Input id="cost-note" value={note} maxLength={300} placeholder={t("notePlaceholder")} onChange={(event) => setNote(event.target.value)} />
        </Field>
        {add.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{add.error.message}</AlertDescription>
          </Alert>
        )}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {common("cancel")}
        </Button>
        <Button
          disabled={!valid || add.isPending}
          onClick={() =>
            amountMinor &&
            add.mutate({ input: { campaign: campaignId, link: link || null, from, to, amountMinor, note: note.trim() || null } }, { onSuccess: onClose })
          }
        >
          {add.isPending && <Spinner />}
          {t("save")}
        </Button>
      </DialogFooter>
    </>
  );
}
