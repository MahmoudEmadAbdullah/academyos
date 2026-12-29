"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import type { ClassSession } from "../../_hooks/use-class-sessions";

const toLocalInput = (iso: string) => {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export function SessionStatusDialog({
  session,
  action,
  pending,
  error,
  onClose,
  onCancel,
  onReschedule,
}: {
  session: ClassSession | null;
  action: "cancel" | "reschedule" | null;
  pending: boolean;
  error?: string | null;
  onClose: () => void;
  onCancel: (reason: string) => void;
  onReschedule: (startsAt: string, reason: string | null) => void;
}) {
  const t = useTranslations("schedule.status");
  const [reason, setReason] = useState("");
  const [at, setAt] = useState("");
  const open = Boolean(session && action);
  const value = at || (session ? toLocalInput(new Date(Date.parse(session.startsAt) + 86_400_000).toISOString()) : "");

  const close = () => {
    setReason("");
    setAt("");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{action === "cancel" ? t("cancelTitle") : t("rescheduleTitle")}</DialogTitle>
          <DialogDescription>{action === "cancel" ? t("cancelHint") : t("rescheduleHint")}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (action === "cancel") onCancel(reason.trim());
            else onReschedule(new Date(value).toISOString(), reason.trim() || null);
          }}
        >
          {action === "reschedule" && (
            <Field>
              <FieldLabel htmlFor="status-at">{t("newTime")}</FieldLabel>
              <Input id="status-at" type="datetime-local" dir="ltr" value={value} onChange={(event) => setAt(event.target.value)} />
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor="status-reason">{action === "cancel" ? t("reason") : t("reasonOptional")}</FieldLabel>
            <Input id="status-reason" value={reason} maxLength={200} onChange={(event) => setReason(event.target.value)} />
          </Field>
          {error && <FieldError>{error}</FieldError>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              {t("back")}
            </Button>
            <Button type="submit" variant={action === "cancel" ? "destructive" : "default"} disabled={pending || (action === "cancel" && !reason.trim())}>
              {pending && <Spinner data-icon="inline-start" />}
              {action === "cancel" ? t("cancel") : t("reschedule")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
