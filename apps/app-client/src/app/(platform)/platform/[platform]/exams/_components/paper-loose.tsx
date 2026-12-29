"use client";

import { useState } from "react";
import { IconUserCheck } from "@easy-edu/icons";
import { useLocale, useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { usePlatformStudents } from "../../students/_hooks/use-platform-students";
import ASSIGN_PAPER_SHEET from "../_graphql/mutations/assign-paper-sheet";
import { formLetter } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";
import { type PaperLooseCopy, usePaperLooseSheets } from "../_hooks/use-paper";

export function PaperLoose({ exam, count }: { exam: string; count: number }) {
  const t = useTranslations("exams.paper");
  const copies = usePaperLooseSheets(exam, count > 0);
  if (!count || !copies.data?.length) return null;

  return (
    <section className="rounded-2xl border bg-card">
      <header className="border-b px-4 py-3">
        <h3 className="font-semibold">{t("looseTitle", { count: copies.data.length })}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{t("looseHint")}</p>
      </header>
      <ul className="divide-y">
        {copies.data.map((copy) => (
          <LooseRow key={copy.copy} exam={exam} copy={copy} />
        ))}
      </ul>
    </section>
  );
}

function LooseRow({ exam, copy }: { exam: string; copy: PaperLooseCopy }) {
  const t = useTranslations("exams.paper");
  const locale = useLocale();
  const { can } = usePlatform();
  const [search, setSearch] = useState("");
  const query = search.trim();
  const students = usePlatformStudents({ search: query || undefined, limit: 6 });
  const assign = useExamAction(ASSIGN_PAPER_SHEET);

  return (
    <li className="space-y-3 px-4 py-3 text-sm">
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{t("sheet.copy", { copy: copy.copy })}</span>
        <span className="text-muted-foreground">· {t("sheet.form", { letter: formLetter(copy.formIndex, locale) })}</span>
        <span className="text-muted-foreground">· {t("pagesRead", { matched: copy.read, total: copy.pages })}</span>
        {copy.generic && <Badge variant="muted">{t("genericBadge")}</Badge>}
      </p>
      {copy.generic && copy.codeIssue && (
        <p className="text-warning">
          {t(`codeIssue.${copy.codeIssue}`)}
          {copy.codeRead && (
            <>
              {" "}
              {t("codeRead")}{" "}
              <bdi dir="ltr" className="font-mono tracking-widest">
                {copy.codeRead}
              </bdi>
            </>
          )}
        </p>
      )}
      {copy.codeCropUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={copy.codeCropUrl} alt={t("codeCropAlt")} className="max-h-40 rounded-lg border bg-white" />
      )}
      {copy.nameCropUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={copy.nameCropUrl} alt={t("nameCropAlt")} className="max-h-16 rounded-lg border bg-white" />
      )}
      {can("PLATFORM_EXAMS_GRADE") && (
        <div className="space-y-2">
          <Input className="max-w-sm" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("searchStudent")} />
          {query.length >= 2 && (
            <ul className="flex flex-wrap gap-2">
              {(students.data?.data ?? []).map((student) => (
                <li key={student._id}>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={assign.isPending}
                    onClick={() => assign.mutate({ input: { exam, copy: copy.copy, platformAccount: student._id } })}
                  >
                    <IconUserCheck data-icon="inline-start" />
                    {student.displayName || student.fullname}
                    {student.phone ? <span className="text-muted-foreground" dir="ltr">{student.phone}</span> : null}
                  </Button>
                </li>
              ))}
              {students.data && !students.data.data.length && <li className="text-muted-foreground">{t("noStudentFound")}</li>}
            </ul>
          )}
          {assign.error && <p role="alert" className="text-destructive">{assign.error.message}</p>}
        </div>
      )}
    </li>
  );
}
