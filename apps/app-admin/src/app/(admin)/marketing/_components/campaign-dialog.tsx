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
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { toMinor } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { CAMPAIGN_STATUSES, type Campaign, type CampaignStatus, useCreateCampaign, useUpdateCampaign } from "../_hooks/use-marketing";

export function CampaignDialog({ open, target, onClose, onCreated }: { open: boolean; target: Campaign | null; onClose: () => void; onCreated?: (id: string) => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">{open && <Body key={target?._id ?? "new"} target={target} onClose={onClose} onCreated={onCreated} />}</DialogContent>
    </Dialog>
  );
}

function Body({ target, onClose, onCreated }: { target: Campaign | null; onClose: () => void; onCreated?: (id: string) => void }) {
  const t = useTranslations("marketing.campaignForm");
  const labels = useTranslations("marketing");
  const common = useTranslations("common");
  const create = useCreateCampaign();
  const update = useUpdateCampaign();
  const action = target ? update : create;

  const [name, setName] = useState(target?.name ?? "");
  const [goal, setGoal] = useState(target?.goal ?? "");
  const [startsOn, setStartsOn] = useState(target?.startsOn ?? "");
  const [endsOn, setEndsOn] = useState(target?.endsOn ?? "");
  const [budget, setBudget] = useState(target?.budgetMinor != null ? String(target.budgetMinor / 100) : "");
  const [status, setStatus] = useState<CampaignStatus>(target?.status ?? "active");

  const budgetMinor = budget.trim() === "" ? null : toMinor(budget);
  const valid = name.trim().length >= 2 && (budget.trim() === "" || budgetMinor !== null) && (!startsOn || !endsOn || endsOn >= startsOn);

  const submit = () => {
    if (!valid) return;
    const input = { name: name.trim(), goal: goal.trim() || null, startsOn: startsOn || null, endsOn: endsOn || null, budgetMinor };
    if (target) update.mutate({ id: target._id, input: { ...input, status } }, { onSuccess: onClose });
    else
      create.mutate(
        { input },
        {
          onSuccess: (result) => {
            onClose();
            onCreated?.(result.data._id);
          },
        },
      );
  };

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t(target ? "editTitle" : "createTitle")}</DialogTitle>
        <DialogDescription>{t("hint")}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <Field>
          <FieldLabel htmlFor="campaign-name">{t("name")}</FieldLabel>
          <Input id="campaign-name" autoFocus value={name} maxLength={120} placeholder={t("namePlaceholder")} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="campaign-goal">{t("goal")}</FieldLabel>
          <Textarea id="campaign-goal" rows={2} value={goal} maxLength={1000} placeholder={t("goalPlaceholder")} onChange={(event) => setGoal(event.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="campaign-start">{t("startsOn")}</FieldLabel>
            <Input id="campaign-start" type="date" dir="ltr" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="campaign-end">{t("endsOn")}</FieldLabel>
            <Input id="campaign-end" type="date" dir="ltr" value={endsOn} min={startsOn || undefined} onChange={(event) => setEndsOn(event.target.value)} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="campaign-budget">{t("budget")}</FieldLabel>
          <Input id="campaign-budget" inputMode="decimal" dir="ltr" value={budget} placeholder="5000" onChange={(event) => setBudget(event.target.value)} />
          <p className="text-xs text-muted-foreground">{t("budgetHint")}</p>
        </Field>
        {target && (
          <Field>
            <FieldLabel htmlFor="campaign-status">{t("status")}</FieldLabel>
            <NativeSelect id="campaign-status" value={status} onChange={(event) => setStatus(event.target.value as CampaignStatus)}>
              {CAMPAIGN_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {labels(`campaignStatus.${value}`)}
                </option>
              ))}
            </NativeSelect>
            <p className="text-xs text-muted-foreground">{t("statusHint")}</p>
          </Field>
        )}
        {action.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{action.error.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {common("cancel")}
        </Button>
        <Button disabled={!valid || action.isPending} onClick={submit}>
          {action.isPending && <Spinner />}
          {t(target ? "save" : "create")}
        </Button>
      </DialogFooter>
    </>
  );
}
