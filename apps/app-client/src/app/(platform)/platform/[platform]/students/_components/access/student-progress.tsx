"use client";

import { useTranslations } from "next-intl";
import { IconCertificate } from "@easy-edu/icons";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { useStudentProgress } from "../../_hooks/use-access";

export function StudentProgress({ studentId }: { studentId: string }) {
  const t = useTranslations("access");
  const progress = useStudentProgress(studentId);

  if (progress.isPending) return <Skeleton className="h-20 rounded-lg" />;

  const courses = progress.data ?? [];
  if (!courses.length) {
    return <p className="text-muted-foreground text-sm">{t("noProgress")}</p>;
  }

  return (
    <ul className="space-y-3">
      {courses.map((row) => {
        const percent = Math.round(row.completion.ratio * 100);

        return (
          <li key={row.course} className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm">
              <span className="truncate font-medium">{row.title}</span>
              {row.completion.finished && row.certificate && (
                <IconCertificate className="text-primary size-4 shrink-0" aria-label={t("earnedCertificate")} />
              )}
              <span className="text-muted-foreground ms-auto shrink-0 tabular-nums">
                {row.completion.completed}/{row.completion.total}
              </span>
            </div>

            <div
              className="bg-muted h-1.5 overflow-hidden rounded-full"
              role="progressbar"
              aria-valuenow={row.completion.completed}
              aria-valuemin={0}
              aria-valuemax={row.completion.total}
              aria-label={row.title}
            >
              <div
                className={row.completion.finished ? "bg-primary h-full" : "bg-primary/60 h-full"}
                style={{ inlineSize: `${percent}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
