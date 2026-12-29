"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertTriangle, IconCheck, IconClockHour4, IconEyeOff, IconFlag, IconHistory, IconInbox, IconSparkles, IconX } from "@easy-edu/icons";
import { cn } from "cn";

import { DataPager } from "@academyos/frontend-shared/components/custom/data-pager";
import { IconBadge } from "@/components/custom/icon-badge";
import { PageHeader } from "@/components/custom/page-header";
import { StatCard } from "@/components/custom/stat-card";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { type Author, QUEUE_BUCKETS, type QueueBucket, type QueueItem, TARGET_TYPES, type TargetType, useCommunityActions, useCommunityQueue } from "../_hooks/use-community";
import { AiScore, AuthorLine, BanDialog, LogSheet, RejectDialog } from "./shared";

const REASON_TONE: Record<QueueItem["reason"], "destructive" | "warning" | "default" | "muted"> = {
  reported: "destructive",
  auto_hidden: "destructive",
  appeal: "warning",
  revision: "default",
  ai_unsure: "default",
  stuck: "muted",
  profile: "default",
};

export function QueueView() {
  const t = useTranslations("community.queue");
  const format = useFormatter();
  const [bucket, setBucket] = useState<QueueBucket>("all");
  const [type, setType] = useState<TargetType | null>(null);
  const [page, setPage] = useState(1);
  const [banning, setBanning] = useState<Author | null>(null);
  const [log, setLog] = useState<{ target: string; title: string } | null>(null);
  const queue = useCommunityQueue(bucket, type, page);
  const counts = queue.data?.counts;
  const number = (value?: number) => (value === undefined ? "—" : format.number(value));

  const icons = { all: IconInbox, reported: IconFlag, review: IconClockHour4, stuck: IconAlertTriangle } as const;

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {QUEUE_BUCKETS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setBucket(key);
              setPage(1);
            }}
            aria-pressed={bucket === key}
            className={cn("rounded-2xl text-start outline-none ring-offset-2 transition focus-visible:ring-2 focus-visible:ring-ring", bucket === key && "ring-2 ring-primary")}
          >
            <StatCard
              label={t(`bucket.${key}`)}
              value={number(counts?.[key])}
              icon={icons[key]}
              tone={key !== "all" && (counts?.[key] ?? 0) > 0 ? "warning" : "default"}
              loading={queue.isPending}
            />
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{t(`bucketHint.${bucket}`)}</p>
        <NativeSelect
          aria-label={t("type")}
          value={type ?? ""}
          className="w-44"
          onChange={(event) => {
            setType((event.target.value || null) as TargetType | null);
            setPage(1);
          }}
        >
          <option value="">{t("allTypes")}</option>
          {TARGET_TYPES.map((value) => (
            <option key={value} value={value}>
              {t(`types.${value}`)}
            </option>
          ))}
        </NativeSelect>
      </div>

      {queue.isPending ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-64 rounded-2xl" />
          ))}
        </div>
      ) : queue.error ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
          <IconBadge icon={IconAlertTriangle} size="lg" />
          <p className="text-sm text-muted-foreground">{queue.error.message}</p>
          <Button variant="outline" size="sm" onClick={() => queue.refetch()}>
            {t("retry")}
          </Button>
        </div>
      ) : !queue.data?.items.length ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card py-14 text-center">
          <IconBadge icon={IconCheck} size="lg" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
        </div>
      ) : (
        <>
          <ul className={cn("space-y-4", queue.isPlaceholderData && "opacity-60")}>
            {queue.data.items.map((item) => (
              <QueueCard key={`${item.type}:${item._id}`} item={item} onBan={setBanning} onLog={() => setLog({ target: item._id, title: item.title ?? item.post?.title ?? "" })} />
            ))}
          </ul>
          <DataPager pagination={queue.data.pagination} onPageChange={setPage} pageSizeOptions={[20]} />
        </>
      )}

      <BanDialog author={banning} onClose={() => setBanning(null)} />
      <LogSheet target={log} onClose={() => setLog(null)} />
    </div>
  );
}

function QueueCard({ item, onBan, onLog }: { item: QueueItem; onBan: (author: Author) => void; onLog: () => void }) {
  const t = useTranslations("community.queue");
  const format = useFormatter();
  const { can } = useAdmin();
  const canWrite = can("COMMUNITY_WRITE");
  const { moderate } = useCommunityActions();
  const [rejecting, setRejecting] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const revision = item.reason === "revision" || (item.reason === "appeal" && item.revision?.state === "review");
  const busy = moderate.isPending;
  const act = (action: "approve" | "hide" | "restore") => moderate.mutate({ type: item.type, id: item._id, action, revision });
  const long = item.body.length > 600;

  return (
    <li className="overflow-hidden rounded-2xl border bg-card">
      <header className="flex flex-wrap items-center gap-2 border-b bg-muted/30 px-5 py-3">
        <Badge variant={REASON_TONE[item.reason]}>{t(`reason.${item.reason}`)}</Badge>
        <Badge variant="outline" bordered>
          {t(`types.${item.type}`)}
        </Badge>
        <span className="text-xs text-muted-foreground">{format.relativeTime(new Date(item.createdAt))}</span>
        <Button variant="ghost" size="sm" className="ms-auto" onClick={onLog}>
          <IconHistory />
          {t("history")}
        </Button>
      </header>

      <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0 space-y-3">
          {item.type !== "post" && item.post && <p className="text-xs text-muted-foreground">{t("onPost", { title: item.post.title })}</p>}
          {item.title && (
            <h3 className="font-semibold leading-snug" dir="auto">
              {item.title}
            </h3>
          )}

          {revision && item.revision ? (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border p-3">
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">{t("current")}</p>
                <p className="line-clamp-[12] whitespace-pre-line break-words text-sm leading-relaxed" dir="auto">
                  {item.body}
                </p>
              </div>
              <div className="rounded-xl border border-primary/30 bg-primary/[0.04] p-3">
                <p className="mb-1.5 text-xs font-medium text-primary">{t("proposed")}</p>
                {item.revision.title && (
                  <p className="mb-1 text-sm font-semibold" dir="auto">
                    {item.revision.title}
                  </p>
                )}
                <p className="line-clamp-[12] whitespace-pre-line break-words text-sm leading-relaxed" dir="auto">
                  {item.revision.body}
                </p>
              </div>
            </div>
          ) : (
            <div>
              <p className={cn("whitespace-pre-line break-words text-sm leading-relaxed text-foreground/90", !expanded && long && "line-clamp-[10]")} dir="auto">
                {item.body}
              </p>
              {long && (
                <button type="button" onClick={() => setExpanded((value) => !value)} className="mt-1 text-xs font-medium text-primary">
                  {expanded ? t("less") : t("more")}
                </button>
              )}
            </div>
          )}

          <AuthorLine author={item.author} onBan={canWrite ? onBan : undefined} />
        </div>

        <aside className="space-y-3">
          <div className="rounded-xl border p-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <IconSparkles className="size-4 text-icon" aria-hidden="true" />
              {t("ai")}
            </p>
            {item.moderation.by ? (
              <div className="space-y-1.5 text-sm">
                <p className="flex items-center justify-between gap-2">
                  <span className="font-medium">{item.moderation.verdict ? t(`verdict.${item.moderation.verdict}`) : "—"}</span>
                  <AiScore score={item.moderation.score} />
                </p>
                {item.moderation.reasonCode && <p className="text-xs text-destructive">{t(`reasons.${item.moderation.reasonCode}`)}</p>}
                {item.moderation.note && <p className="text-xs leading-relaxed text-muted-foreground">{item.moderation.note}</p>}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">{t("aiNone")}</p>
            )}
          </div>

          {item.reports.open > 0 && (
            <div className="rounded-xl border border-destructive/25 bg-destructive/[0.04] p-3">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-destructive">
                <IconFlag className="size-4" aria-hidden="true" />
                {t("reports", { count: item.reports.open })}
              </p>
              <ul className="space-y-1 text-xs">
                {item.reports.reasons.map((row) => (
                  <li key={row.reason} className="flex justify-between gap-2">
                    <span>{t(`reportReasons.${row.reason}`)}</span>
                    <span className="tabular-nums text-muted-foreground">{row.count}</span>
                  </li>
                ))}
              </ul>
              {item.reports.notes.map((note) => (
                <p key={note} className="mt-2 rounded-lg bg-card px-2 py-1.5 text-xs text-muted-foreground" dir="auto">
                  «{note}»
                </p>
              ))}
            </div>
          )}
        </aside>
      </div>

      {canWrite && (
        <footer className="flex flex-wrap items-center gap-2 border-t px-5 py-3">
          <Button size="sm" disabled={busy} onClick={() => act("approve")}>
            <IconCheck />
            {item.reason === "reported" ? t("keep") : revision || item.type === "profile" ? t("approveEdit") : t("approve")}
          </Button>
          <Button size="sm" variant="destructive" disabled={busy} onClick={() => setRejecting(true)}>
            <IconX />
            {revision || item.type === "profile" ? t("rejectEdit") : t("reject")}
          </Button>
          {!revision && item.type !== "profile" && item.status !== "pending" && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => act("hide")}>
              <IconEyeOff />
              {t("hide")}
            </Button>
          )}
          {moderate.error && <p className="text-sm text-destructive">{moderate.error.message}</p>}
        </footer>
      )}

      <RejectDialog
        open={rejecting}
        pending={busy}
        onClose={() => setRejecting(false)}
        onConfirm={(reasonCode, note) =>
          moderate.mutate({ type: item.type, id: item._id, action: "reject", reasonCode, note: note || undefined, revision }, { onSuccess: () => setRejecting(false) })
        }
      />
    </li>
  );
}
