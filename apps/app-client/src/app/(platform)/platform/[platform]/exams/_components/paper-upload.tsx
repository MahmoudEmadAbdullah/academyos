"use client";

import { useRef, useState } from "react";
import { IconCamera, IconCircleCheck, IconCloudUpload, IconLoader2, IconRefresh, IconAlertTriangle } from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";

import RETRY_PAPER_SCAN from "../_graphql/mutations/retry-paper-scan";
import type { Exam } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";
import { type UploadState, usePaperProgress, useUploadPaperScans } from "../_hooks/use-paper";
import { PaperAiCard } from "./paper-ai-card";
import { PaperLoose } from "./paper-loose";
import { PaperScanLink } from "./paper-scan-link";

const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

export function PaperUpload({ exam }: { exam: Exam }) {
  const t = useTranslations("exams.paper");
  const format = useFormatter();
  const { can } = usePlatform();
  const progress = usePaperProgress(exam._id, exam.status !== "DRAFT");
  const [states, setStates] = useState<UploadState[]>([]);
  const upload = useUploadPaperScans(exam._id, setStates);
  const retry = useExamAction(RETRY_PAPER_SCAN);
  const files = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  if (exam.status === "DRAFT") {
    return <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("publishFirst")}</p>;
  }

  const send = (list: FileList | null) => {
    if (!list?.length || upload.isPending) return;
    upload.mutate(Array.from(list));
  };

  const data = progress.data;
  const canScan = can("PLATFORM_EXAMS_SCAN");

  return (
    <div className="space-y-4">
      {progress.isPending ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : data ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Stat label={t("stat.printed")} value={format.number(data.printed)} />
          <Stat label={t("stat.received")} value={format.number(data.received)} />
          <Stat label={t("stat.complete")} value={format.number(data.complete)} />
          <Stat label={t("stat.review")} value={format.number(data.marksToReview + data.essaysToGrade)} warn={data.marksToReview + data.essaysToGrade > 0} />
        </div>
      ) : null}

      {canScan && (
        <section
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            send(event.dataTransfer.files);
          }}
          className={cn(
            "flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition-colors",
            dragging ? "border-primary bg-primary/5" : "bg-card",
          )}
        >
          <IconCloudUpload className="size-9 text-icon" aria-hidden="true" />
          <div>
            <p className="font-medium">{t("dropTitle")}</p>
            <p className="mt-1 max-w-lg text-sm text-muted-foreground">{t("dropHint")}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button disabled={upload.isPending} onClick={() => files.current?.click()}>
              <IconCloudUpload data-icon="inline-start" />
              {t("chooseFiles")}
            </Button>
            <Button variant="outline" disabled={upload.isPending} onClick={() => camera.current?.click()}>
              <IconCamera data-icon="inline-start" />
              {t("takePhoto")}
            </Button>
          </div>
          <input ref={files} type="file" multiple accept={ACCEPT} className="hidden" onChange={(event) => send(event.target.files)} />
          <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(event) => send(event.target.files)} />
          <p className="text-xs text-muted-foreground">{t("photoTips")}</p>
        </section>
      )}

      {canScan && <PaperScanLink exam={exam._id} />}

      {states.length > 0 && (
        <ul className="space-y-1 rounded-2xl border bg-card p-4 text-sm">
          {states.map((state, i) => (
            <li key={`${state.name}-${i}`} className="flex items-center gap-2">
              {state.status === "uploading" ? (
                <IconLoader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
              ) : state.status === "done" ? (
                <IconCircleCheck className="size-4 shrink-0 text-success" aria-hidden="true" />
              ) : (
                <IconAlertTriangle className="size-4 shrink-0 text-destructive" aria-hidden="true" />
              )}
              <span className="min-w-0 truncate">{state.name}</span>
              {state.status === "failed" && (
                <span className="text-destructive">{t(`uploadError.${state.error === "TYPE" || state.error === "SIZE" ? state.error : "UPLOAD"}`)}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {upload.error && <p role="alert" className="text-sm text-destructive">{upload.error.message}</p>}

      {data && <PaperLoose exam={exam._id} count={data.unassigned} />}

      {data && <PaperAiCard exam={exam} ai={data.ai} />}

      {data && data.missing.length > 0 && (
        <details className="rounded-2xl border bg-card p-4 text-sm">
          <summary className="cursor-pointer font-medium">{t("missing", { count: data.missing.length })}</summary>
          <p className="mt-2 text-muted-foreground">{data.missing.map((row) => row.name ?? t("unnamed")).join("، ")}</p>
        </details>
      )}

      {data && data.scans.length > 0 && (
        <section className="rounded-2xl border bg-card">
          <h3 className="border-b px-4 py-3 font-semibold">{t("filesTitle")}</h3>
          <ul className="divide-y">
            {data.scans.map((scan) => {
              const matched = scan.pages.filter((page) => page.status === "MATCHED").length;
              const rejected = scan.pages.filter((page) => page.status === "REJECTED");
              const working = scan.status === "UPLOADED" || scan.status === "PROCESSING";
              return (
                <li key={scan._id} className="space-y-1 px-4 py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={working ? "default" : scan.status === "MATCHED" ? "success" : "destructive"}>
                      {t(`scanStatus.${scan.status}`)}
                    </Badge>
                    <span className="text-muted-foreground">
                      {scan.mimetype === "application/pdf" ? t("pdfFile") : t("imageFile")}
                      {scan.createdAt && ` · ${format.dateTime(new Date(scan.createdAt), { timeStyle: "short", dateStyle: "short" })}`}
                    </span>
                    {!working && scan.pages.length > 0 && (
                      <span className="text-muted-foreground">{t("pagesRead", { matched, total: scan.pages.length })}</span>
                    )}
                    {canScan && scan.problem === "FAILED" && (
                      <Button variant="ghost" size="sm" disabled={retry.isPending} onClick={() => retry.mutate({ exam: exam._id, scan: scan._id })}>
                        <IconRefresh data-icon="inline-start" />
                        {t("retry")}
                      </Button>
                    )}
                  </div>
                  {scan.problem && !scan.pages.length && <p className="text-destructive">{t(`problem.${scan.problem}`)}</p>}
                  {rejected.length > 0 && (
                    <ul className="space-y-0.5 text-destructive">
                      {rejected.slice(0, 10).map((page) => (
                        <li key={page.index}>
                          {scan.pages.length > 1 && `${t("pageN", { number: page.index + 1 })}: `}
                          {page.problem ? t(`problem.${page.problem}`) : ""}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums", warn && "text-warning")}>{value}</p>
    </div>
  );
}
