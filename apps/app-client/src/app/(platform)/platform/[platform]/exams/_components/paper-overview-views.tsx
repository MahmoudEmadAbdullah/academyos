"use client";

import { useState } from "react";
import Link from "next/link";
import { IconChevronLeft } from "@easy-edu/icons";
import { useFormatter, useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { useExam } from "../_hooks/use-exams";
import { type PaperExamOverview, usePaperOverview } from "../_hooks/use-paper";
import { PaperUpload } from "./paper-upload";

function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">{text}</p>;
}

function useRows() {
  const overview = usePaperOverview();
  return { ...overview, rows: overview.data ?? [] };
}

export function PaperUploadPage() {
  const t = useTranslations("exams.paper.overview");
  const { rows, isPending } = useRows();
  const open = rows.filter((row) => !row.exam.resultsReleasedAt);
  const [picked, setPicked] = useState("");
  const exam = picked || open[0]?.exam._id || "";

  if (isPending) return <Skeleton className="h-48 rounded-2xl" />;
  if (!open.length) return <Empty text={t("noOpen")} />;

  return (
    <div className="space-y-4">
      <label className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-medium">{t("pickExam")}</span>
        <NativeSelect className="w-auto min-w-64" value={exam} onChange={(event) => setPicked(event.target.value)}>
          {open.map((row) => (
            <option key={row.exam._id} value={row.exam._id}>{row.exam.title}</option>
          ))}
        </NativeSelect>
      </label>
      {exam && <UploadFor exam={exam} />}
    </div>
  );
}

function UploadFor({ exam }: { exam: string }) {
  const query = useExam(exam);
  if (!query.data) return <Skeleton className="h-48 rounded-2xl" />;
  return <PaperUpload key={exam} exam={query.data.exam} />;
}

export function PaperReviewPage() {
  const t = useTranslations("exams.paper.overview");
  const format = useFormatter();
  const { subdomain } = usePlatform();
  const { rows, isPending } = useRows();
  const waiting = rows.filter((row) => !row.exam.resultsReleasedAt && row.marksToReview + row.essaysToGrade + row.unassigned > 0);

  if (isPending) return <Skeleton className="h-48 rounded-2xl" />;
  if (!waiting.length) return <Empty text={t("nothingWaiting")} />;

  const go = (row: PaperExamOverview, tab: string) => platformHref(subdomain, `/paper/${row.exam._id}?tab=${tab}`);

  return (
    <ul className="space-y-3">
      {waiting.map((row) => (
        <li key={row.exam._id} className="rounded-2xl border bg-card p-4">
          <p className="font-semibold">{row.exam.title}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            {row.marksToReview > 0 && (
              <Link href={go(row, "marks")} className="inline-flex items-center gap-1 rounded-full border px-3 py-1 hover:border-primary/50">
                {t("marks", { count: row.marksToReview })}
                <IconChevronLeft className="size-4 ltr:-scale-x-100" aria-hidden="true" />
              </Link>
            )}
            {row.essaysToGrade > 0 && (
              <Link href={go(row, "grading")} className="inline-flex items-center gap-1 rounded-full border px-3 py-1 hover:border-primary/50">
                {t("essays", { count: row.essaysToGrade })}
                <IconChevronLeft className="size-4 ltr:-scale-x-100" aria-hidden="true" />
              </Link>
            )}
            {row.unassigned > 0 && (
              <Link href={go(row, "upload")} className="inline-flex items-center gap-1 rounded-full border px-3 py-1 hover:border-primary/50">
                {t("unassigned", { count: row.unassigned })}
                <IconChevronLeft className="size-4 ltr:-scale-x-100" aria-hidden="true" />
              </Link>
            )}
            <span className="ms-auto self-center text-muted-foreground">{t("received", { received: format.number(row.received), printed: format.number(row.printed) })}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PaperReportsPage() {
  const t = useTranslations("exams.paper.overview");
  const format = useFormatter();
  const { subdomain } = usePlatform();
  const { rows, isPending } = useRows();
  const graded = rows.filter((row) => row.graded > 0);

  if (isPending) return <Skeleton className="h-48 rounded-2xl" />;
  if (!graded.length) return <Empty text={t("noResults")} />;

  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-muted-foreground">
            <th scope="col" className="px-4 py-3 text-start font-medium">{t("colExam")}</th>
            <th scope="col" className="px-4 py-3 text-start font-medium">{t("colGraded")}</th>
            <th scope="col" className="px-4 py-3 text-start font-medium">{t("colAverage")}</th>
            <th scope="col" className="px-4 py-3 text-start font-medium">{t("colBelow")}</th>
            <th scope="col" className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {graded.map((row) => (
            <tr key={row.exam._id} className="border-t">
              <td className="px-4 py-3 font-medium">
                {row.exam.title}
                {row.exam.resultsReleasedAt && <Badge variant="success" className="ms-2">{t("released")}</Badge>}
              </td>
              <td className="px-4 py-3 tabular-nums">{format.number(row.graded)} / {format.number(row.received)}</td>
              <td className="px-4 py-3 tabular-nums">{row.average === null ? "—" : format.number(row.average, { style: "percent" })}</td>
              <td className="px-4 py-3 tabular-nums">{row.below ? <Badge variant="warning">{format.number(row.below)}</Badge> : "—"}</td>
              <td className="px-4 py-3 text-end">
                <Link href={platformHref(subdomain, `/paper/${row.exam._id}?tab=results`)} className="font-medium text-primary hover:underline">
                  {t("details")}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
