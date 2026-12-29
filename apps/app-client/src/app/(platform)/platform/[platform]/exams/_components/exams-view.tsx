"use client";

import { useState } from "react";
import Link from "next/link";
import { IconChecklist, IconPlus } from "@easy-edu/icons";
import { useFormatter, useNow, useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { type ExamDelivery, type ExamPhase, examPhase } from "../_hooks/types";
import { useExams } from "../_hooks/use-exams";
import { CreateAssessmentDialog } from "./create-assessment-dialog";

export const PHASE_VARIANT: Record<ExamPhase, "muted" | "warning" | "success" | "default"> = {
  DRAFT: "warning",
  SCHEDULED: "default",
  OPEN: "success",
  CLOSED: "muted",
};

export function ExamsView({ delivery = "ONLINE" }: { delivery?: ExamDelivery }) {
  const t = useTranslations("exams");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const { subdomain, can } = usePlatform();
  const query = useExams();
  const exams = { ...query, data: query.data?.filter((exam) => (exam.delivery ?? "ONLINE") === delivery && exam.kind !== "HOMEWORK") };
  const paper = delivery === "PAPER";
  const base = paper ? "/paper" : "/exams";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">{can("PLATFORM_EXAMS_WRITE") && <CreateExamDialog delivery={delivery} />}</div>

      {exams.isPending ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-36 rounded-2xl" />
        </div>
      ) : exams.error ? (
        <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">{t("loadError")}</p>
      ) : !exams.data?.length ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed py-14 text-center">
          <IconChecklist className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">{paper ? t("paper.emptyTitle") : t("list.emptyTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{paper ? t("paper.emptyHint") : t("list.emptyHint")}</p>
          <Link href={platformHref(subdomain, "/exams/banks")} className="text-sm font-medium text-primary hover:underline">
            {t("list.goBanks")}
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {exams.data.map((exam) => {
            const phase = examPhase(exam, now.getTime());
            return (
              <li key={exam._id}>
                <Link
                  href={platformHref(subdomain, `${base}/${exam._id}`)}
                  className="block h-full rounded-2xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0 truncate font-semibold">{exam.title}</span>
                    <Badge variant={PHASE_VARIANT[phase]} className="shrink-0">
                      {paper && phase === "OPEN" ? t("paper.phaseCollecting") : t(`phase.${phase}`)}
                    </Badge>
                  </span>

                  <span className="mt-1 block text-sm text-muted-foreground">
                    {exam.opensAt
                      ? format.dateTimeRange(new Date(exam.opensAt), new Date(exam.closesAt ?? exam.opensAt), {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : paper
                        ? t("paper.chip")
                        : t("list.noSchedule")}
                  </span>

                  <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span>{t("list.forms", { count: exam.counts.forms })}</span>
                    <span>{t("list.questions", { count: exam.counts.questions })}</span>
                    {exam.status !== "DRAFT" && <span>{t("list.submitted", { count: exam.counts.submitted })}</span>}
                    {exam.counts.toReview > 0 && (
                      <Badge variant="warning">{t("list.toReview", { count: exam.counts.toReview })}</Badge>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function CreateExamDialog({ delivery }: { delivery: ExamDelivery }) {
  const t = useTranslations("exams");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <IconPlus data-icon="inline-start" />
        {delivery === "PAPER" ? t("paper.new") : t("list.new")}
      </Button>
      <CreateAssessmentDialog open={open} onOpenChange={setOpen} preset={{ kind: "UNIT", paper: delivery === "PAPER" }} />
    </>
  );
}
