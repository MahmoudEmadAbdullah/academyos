"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import { type ScheduleBoard, type ScheduleTerm, TERM_NAME_MAX, useScheduleTermActions, useScheduleTerms } from "../../../_hooks/use-schedule-board";
import { useTermLabel } from "./term-label";

const nextDay = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

export function NewTermDialog({
  copyFrom,
  onClose,
  onCreated,
}: {
  copyFrom: string | null;
  onClose: () => void;
  onCreated: (board: ScheduleBoard) => void;
}) {
  const t = useTranslations("schedule.terms");
  const label = useTermLabel();
  const terms = useScheduleTerms();
  const actions = useScheduleTermActions();
  const rows: ScheduleTerm[] = [...(terms.data?.terms ?? [])].sort((a, b) => (b.startsOn ?? "").localeCompare(a.startsOn ?? ""));
  const lastEnd = rows.map((row) => row.endsOn).filter(Boolean).sort().at(-1) ?? null;
  const today = new Date().toISOString().slice(0, 10);
  const suggested = lastEnd && nextDay(lastEnd) > today ? nextDay(lastEnd) : today;

  const [name, setName] = useState("");
  const [startsOn, setStartsOn] = useState<string | null>(null);
  const [endsOn, setEndsOn] = useState("");
  const [source, setSource] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const from = startsOn ?? suggested;
  const copy = source === undefined ? (copyFrom ?? rows.find((row) => row.entries > 0)?._id ?? null) : source;

  const save = () => {
    setError(null);
    if (!name.trim()) return setError(t("errors.name"));
    if (!from || !endsOn || endsOn < from) return setError(t("errors.dates"));
    actions.create.mutate(
      { name: name.trim(), startsOn: from, endsOn, copyFrom: copy },
      { onSuccess: (board) => onCreated(board), onError: (failure) => setError(failure.message) },
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("new")}</DialogTitle>
          <DialogDescription>{t("newHint")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Field>
            <FieldLabel htmlFor="term-name">{t("name")}</FieldLabel>
            <Input
              id="term-name"
              value={name}
              maxLength={TERM_NAME_MAX}
              placeholder={t("namePlaceholder")}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="term-from">{t("startsOn")}</FieldLabel>
              <Input id="term-from" type="date" value={from} onChange={(event) => setStartsOn(event.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="term-to">{t("endsOn")}</FieldLabel>
              <Input id="term-to" type="date" min={from} value={endsOn} onChange={(event) => setEndsOn(event.target.value)} />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="term-copy">{t("copyFrom")}</FieldLabel>
            <NativeSelect id="term-copy" value={copy ?? ""} onChange={(event) => setSource(event.target.value || null)}>
              <option value="">{t("copyNone")}</option>
              {rows.map((row) => (
                <option key={row._id} value={row._id}>
                  {label(row)} — {t("entriesCount", { count: row.entries })}
                </option>
              ))}
            </NativeSelect>
            <p className="text-xs text-muted-foreground">{t("copyHint")}</p>
          </Field>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button onClick={save} disabled={actions.create.isPending}>
            {actions.create.isPending ? <Spinner className="size-3.5" /> : null}
            {t("create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
