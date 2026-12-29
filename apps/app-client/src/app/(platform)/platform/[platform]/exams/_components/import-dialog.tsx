"use client";

import { useRef, useState } from "react";
import { IconDownload, IconFileSpreadsheet, IconUpload } from "@easy-edu/icons";
import { useFormatter, useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { type ImportReport, type SheetError, useQuestionImport } from "../_hooks/use-question-banks";

const SHEET_ERRORS: SheetError[] = ["NOT_XLSX", "TOO_LARGE", "UPLOAD_FAILED"];

export function ImportDialog({ bank, open, onOpenChange }: { bank: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("exams.import");
  const tx = useTranslations("exams");
  const format = useFormatter();
  const input = useRef<HTMLInputElement>(null);

  const { template, upload, run } = useQuestionImport(bank);
  const [key, setKey] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportReport | null>(null);
  const [done, setDone] = useState<ImportReport | null>(null);

  const reset = () => {
    setKey(null);
    setFileName(null);
    setPreview(null);
    setDone(null);
    template.reset();
    upload.reset();
    run.reset();
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    reset();
    setFileName(file.name);
    try {
      const uploaded = await upload.mutateAsync(file);
      setKey(uploaded);
      setPreview(await run.mutateAsync({ key: uploaded, apply: false }));
    } catch {
    } finally {
      if (input.current) input.current.value = "";
    }
  };

  const apply = async () => {
    if (!key) return;
    try {
      setDone(await run.mutateAsync({ key, apply: true }));
    } catch {
    }
  };

  const busy = upload.isPending || run.isPending;
  const report = done ?? preview;
  const blocked = Boolean(preview && !done && preview.issues.length > 0);

  const failure = upload.error ?? run.error ?? template.error;
  const message = failure
    ? SHEET_ERRORS.includes(failure.message as SheetError)
      ? t(`error.${failure.message as SheetError}`)
      : failure.message
    : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) reset();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("hint")}</DialogDescription>
        </DialogHeader>

        <ol className="space-y-3">
          <li className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-primary tabular-nums">{format.number(1)}</span>
            <span className="min-w-0 flex-1 text-sm">{t("step1")}</span>
            <Button type="button" variant="outline" size="sm" disabled={template.isPending} onClick={() => template.mutate()}>
              <IconDownload data-icon="inline-start" />
              {template.isPending ? t("preparing") : t("download")}
            </Button>
          </li>

          <li className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-primary tabular-nums">{format.number(2)}</span>
            <span className="min-w-0 flex-1 text-sm">{t("step2")}</span>
            <input
              ref={input}
              type="file"
              accept=".xlsx"
              className="sr-only"
              onChange={(event) => pick(event.target.files?.[0])}
              aria-label={t("upload")}
            />
            <Button type="button" size="sm" disabled={busy} onClick={() => input.current?.click()}>
              <IconUpload data-icon="inline-start" />
              {upload.isPending ? t("uploading") : run.isPending && !report ? t("reading") : t("upload")}
            </Button>
          </li>
        </ol>

        {message && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {message}
          </p>
        )}

        {report && (
          <section className="space-y-3" aria-live="polite">
            <div className="flex items-center gap-2 text-sm font-medium">
              <IconFileSpreadsheet className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 truncate">
                {done ? t("doneTitle", { count: done.imported }) : t("previewTitle", { count: report.total })}
                {fileName && !done ? <span className="font-normal text-muted-foreground"> · {fileName}</span> : null}
              </span>
            </div>

            <dl className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-success/10 p-3">
                <dd className="text-xl font-semibold text-success tabular-nums">{format.number(done ? done.imported : report.valid)}</dd>
                <dt className="text-xs text-muted-foreground">{done ? t("imported") : blocked ? t("validOnly") : t("valid")}</dt>
              </div>
              <div className="rounded-xl bg-muted p-3">
                <dd className="text-xl font-semibold tabular-nums">{format.number(report.duplicates.length)}</dd>
                <dt className="text-xs text-muted-foreground">{t("duplicates")}</dt>
              </div>
              <div className="rounded-xl bg-destructive/10 p-3">
                <dd className="text-xl font-semibold text-destructive tabular-nums">{format.number(report.issues.length)}</dd>
                <dt className="text-xs text-muted-foreground">{t("invalid")}</dt>
              </div>
            </dl>

            {blocked && (
              <p role="alert" className="rounded-lg bg-warning/12 px-3 py-2 text-sm text-warning">
                {t("blocked", { count: report.issues.length })}
              </p>
            )}

            {report.issues.length > 0 && (
              <div className="rounded-xl border">
                <p className="border-b px-3 py-2 text-xs font-medium text-muted-foreground">{t("issuesTitle")}</p>
                <ul className="max-h-48 divide-y overflow-y-auto text-sm">
                  {report.issues.map((issue) => (
                    <li key={issue.row} className="flex gap-3 px-3 py-2">
                      <span className="shrink-0 font-medium tabular-nums">{t("row", { row: issue.row })}</span>
                      <span className="text-muted-foreground">{issue.errors.join(" · ")}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>{done ? t("close") : tx("cancel")}</DialogClose>
          {preview && !done && (
            <Button type="button" disabled={busy || blocked || preview.valid === 0} onClick={apply}>
              {run.isPending ? t("importing") : t("apply", { count: preview.valid })}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
