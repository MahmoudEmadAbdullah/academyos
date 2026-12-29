"use client";

import { useState } from "react";
import { IconBook2, IconFileDescription, IconListNumbers, IconPrinter } from "@easy-edu/icons";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { answerSheetsHtml, bookletHtml, printHtml, type SheetLabels, studentCodesHtml } from "../_hooks/paper-print";
import { type Exam, type ExamForm, formLetter } from "../_hooks/types";
import { type PaperSheets as Prepared, usePaperStudentCodes, usePrepareBlankSheets, usePrepareSheets } from "../_hooks/use-paper";

export function PaperSheets({ exam, forms }: { exam: Exam; forms: ExamForm[] }) {
  const t = useTranslations("exams.paper");
  const locale = useLocale();
  const format = useFormatter();
  const { can } = usePlatform();
  const prepare = usePrepareSheets(exam._id);
  const blank = usePrepareBlankSheets(exam._id);
  const generic = usePrepareBlankSheets(exam._id);
  const codes = usePaperStudentCodes(exam._id);
  const [genericCount, setGenericCount] = useState("30");
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [search, setSearch] = useState("");
  const [spare, setSpare] = useState("10");

  const labels: SheetLabels = {
    form: (letter) => t("sheet.form", { letter }),
    name: t("sheet.name"),
    copy: (copy) => t("sheet.copy", { copy }),
    page: (current, total) => t("sheet.page", { current, total }),
    question: (number) => t("sheet.question", { number }),
    footer: t("sheet.footer"),
    booklet: (letter) => t("sheet.booklet", { letter }),
    answerInBox: (number) => t("sheet.answerInBox", { number }),
    trueFalse: t("sheet.trueFalse"),
    points: (score) => t("sheet.points", { score: format.number(score) }),
    studentCode: t("sheet.studentCode"),
    studentCodeHint: t("sheet.studentCodeHint"),
  };

  if (exam.status === "DRAFT") {
    return <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("publishFirst")}</p>;
  }

  const printSheets = async (accounts?: string[]) => {
    try {
      const data = await prepare.mutateAsync(accounts);
      if (!accounts) setPrepared(data);
      if (!data.sheets.length) return;
      await printHtml(answerSheetsHtml({ examTitle: exam.title, geometry: data.geometry, forms: data.forms, sheets: data.sheets, locale, labels }));
    } catch {}
  };

  const printSpare = async () => {
    try {
      const data = await blank.mutateAsync({ count: Math.min(200, Math.max(1, Number(spare) || 1)) });
      await printHtml(answerSheetsHtml({ examTitle: exam.title, geometry: data.geometry, forms: data.forms, sheets: data.sheets, locale, labels }));
    } catch {}
  };

  const printGeneric = async () => {
    try {
      const data = await generic.mutateAsync({ count: Math.min(200, Math.max(1, Number(genericCount) || 1)), generic: true });
      await printHtml(answerSheetsHtml({ examTitle: exam.title, geometry: data.geometry, forms: data.forms, sheets: data.sheets, locale, labels }));
    } catch {}
  };

  const printCodes = async () => {
    try {
      const rows = await codes.mutateAsync();
      await printHtml(
        studentCodesHtml({
          examTitle: exam.title,
          rows,
          locale,
          labels: { title: t("codes.title"), name: t("codes.name"), code: t("codes.code"), unnamed: t("unnamed") },
        }),
      );
    } catch {}
  };

  const printBooklet = (form: ExamForm) => {
    void printHtml(bookletHtml({ examTitle: exam.title, instructions: exam.instructions, form, locale, labels }));
  };

  const shown = (prepared?.sheets ?? []).filter((sheet) => !search.trim() || (sheet.name ?? "").includes(search.trim()));

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="font-semibold">{t("howTitle")}</h2>
        <ol className="mt-2 list-decimal space-y-1 ps-5 text-sm text-muted-foreground">
          <li>{t("how.booklet")}</li>
          <li>{t("how.sheets")}</li>
          <li>{t("how.match")}</li>
          <li>{t("how.scan")}</li>
        </ol>
        <p className="mt-3 rounded-lg bg-muted/50 px-3 py-2 text-sm text-muted-foreground">{t("printHint")}</p>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border bg-card p-5">
          <h3 className="flex items-center gap-2 font-semibold">
            <IconBook2 className="size-6 text-icon" aria-hidden="true" />
            {t("bookletTitle")}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("bookletHint")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {forms.map((form) => (
              <Button key={form._id} variant="outline" onClick={() => printBooklet(form)}>
                <IconPrinter data-icon="inline-start" />
                {t("printBooklet", { letter: formLetter(form.index, locale) })}
              </Button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-5">
          <h3 className="flex items-center gap-2 font-semibold">
            <IconFileDescription className="size-6 text-icon" aria-hidden="true" />
            {t("sheetsTitle")}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("sheetsHint")}</p>
          {can("PLATFORM_EXAMS_WRITE") ? (
            <Button className="mt-3" disabled={prepare.isPending} onClick={() => printSheets()}>
              <IconPrinter data-icon="inline-start" />
              {prepare.isPending ? t("preparing") : t("printAll")}
            </Button>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">{t("printNeedsWrite")}</p>
          )}
          {prepared && <p className="mt-2 text-sm text-muted-foreground">{t("preparedCount", { count: prepared.sheets.length })}</p>}
          {prepare.error && <p role="alert" className="mt-2 text-sm text-destructive">{prepare.error.message}</p>}
        </section>
      </div>

      {can("PLATFORM_EXAMS_WRITE") && (
        <section className="rounded-2xl border bg-card p-5">
          <h3 className="flex items-center gap-2 font-semibold">
            <IconFileDescription className="size-6 text-icon" aria-hidden="true" />
            {t("spareTitle")}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("spareHint")}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Input type="number" min={1} max={200} dir="ltr" className="w-24" value={spare} onChange={(event) => setSpare(event.target.value)} aria-label={t("spareCount")} />
            <Button variant="outline" disabled={blank.isPending} onClick={printSpare}>
              <IconPrinter data-icon="inline-start" />
              {blank.isPending ? t("preparing") : t("printSpare")}
            </Button>
          </div>
          {blank.error && <p role="alert" className="mt-2 text-sm text-destructive">{blank.error.message}</p>}
        </section>
      )}

      {can("PLATFORM_EXAMS_WRITE") && (
        <section className="rounded-2xl border bg-card p-5">
          <h3 className="flex items-center gap-2 font-semibold">
            <IconListNumbers className="size-6 text-icon" aria-hidden="true" />
            {t("genericTitle")}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("genericHint")}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Input type="number" min={1} max={200} dir="ltr" className="w-24" value={genericCount} onChange={(event) => setGenericCount(event.target.value)} aria-label={t("spareCount")} />
            <Button variant="outline" disabled={generic.isPending} onClick={printGeneric}>
              <IconPrinter data-icon="inline-start" />
              {generic.isPending ? t("preparing") : t("printGeneric")}
            </Button>
            <Button variant="outline" disabled={codes.isPending} onClick={printCodes}>
              <IconListNumbers data-icon="inline-start" />
              {codes.isPending ? t("preparing") : t("printCodes")}
            </Button>
          </div>
          {(generic.error || codes.error) && <p role="alert" className="mt-2 text-sm text-destructive">{(generic.error ?? codes.error)?.message}</p>}
        </section>
      )}

      {prepared && prepared.sheets.length > 0 && (
        <section className="rounded-2xl border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold">{t("reprintTitle")}</h3>
            <Input className="max-w-xs" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("searchStudent")} />
          </div>
          <ul className="mt-3 divide-y">
            {shown.slice(0, 50).map((sheet) => (
              <li key={sheet.platformAccount ?? sheet.copy} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 truncate">
                  {sheet.name ?? t("unnamed")}{" "}
                  <span className="text-muted-foreground">· {t("sheet.form", { letter: formLetter(sheet.formIndex, locale) })}</span>
                </span>
                <Button variant="ghost" size="sm" disabled={prepare.isPending} onClick={() => sheet.platformAccount && printSheets([sheet.platformAccount])}>
                  <IconPrinter data-icon="inline-start" />
                  {t("reprint")}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
