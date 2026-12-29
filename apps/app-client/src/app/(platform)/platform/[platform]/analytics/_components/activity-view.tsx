"use client";

import { useState } from "react";
import {
  type TablerIcon,
  IconBolt,
  IconCash,
  IconChecks,
  IconClick,
  IconEye,
  IconRefresh,
  IconSchool,
  IconSearch,
  IconSettings,
  IconUserPlus,
} from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { notAfter } from "@academyos/frontend-shared/lib/utils/format";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import {
  EVENT_RECORD_TYPES,
  type EventRecordType,
  type PlatformEvent,
  usePlatformEvents,
} from "../_hooks/use-platform-events";
import { ActivityRow } from "../../_components/activity-feed";

const ICONS: Record<string, TablerIcon> = {
  order_created: IconCash,
  order_paid: IconCash,
  order_rejected: IconCash,
  order_refunded: IconCash,
  proof_submitted: IconCash,
  enrollment_granted: IconUserPlus,
  student_registered: IconUserPlus,
  visitor_identified: IconUserPlus,
  lesson_started: IconSchool,
  lesson_completed: IconChecks,
  course_completed: IconChecks,
  certificate_issued: IconChecks,
  course_viewed: IconEye,
  lesson_viewed: IconEye,
  page_viewed: IconEye,
  search_performed: IconSearch,
};

const FALLBACK: Record<EventRecordType, TablerIcon> = {
  BUSINESS: IconBolt,
  STOREFRONT: IconClick,
  OPERATION: IconSettings,
};

export function ActivityView() {
  const t = useTranslations("analytics");
  const format = useFormatter();
  const money = useMoneyFormat();
  const now = useNow({ updateInterval: 60_000 });

  const [recordType, setRecordType] = useState<EventRecordType | null>(null);
  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage, refetch, isRefetching } =
    usePlatformEvents(recordType);

  const events = data?.pages.flatMap((page) => page.data) ?? [];

  const label = (event: PlatformEvent): string => {
    if (event.recordType === "OPERATION") return t("activity.operation", { name: event.type });
    return t.has(`activity.event.${event.type}`) ? t(`activity.event.${event.type}`) : event.type;
  };

  const detail = (event: PlatformEvent): string | null => {
    if (event.amountMinor !== null) {
      return [event.code, money(event.amountMinor, event.currency)].filter(Boolean).join(" · ");
    }
    if (event.term) return `«${event.term}»`;
    if (event.type === "video_milestone" && event.value !== null) {
      return format.number(event.value / 100, { style: "percent" });
    }
    if (event.type === "session_started" && event.source) {
      return t("activity.from", { source: event.source === "direct" ? t("sourceDirect") : event.source });
    }
    if (event.recordType === "OPERATION") return event.ok === false ? t("activity.failed") : null;
    return event.path;
  };

  const who = (event: PlatformEvent): string => {
    if (event.actor?.name) return event.actor.name;
    return t(`activity.actor.${event.actor?.kind ?? "SYSTEM"}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg bg-muted p-0.5" role="tablist" aria-label={t("activity.filterLabel")}>
          {[null, ...EVENT_RECORD_TYPES].map((option) => (
            <button
              key={option ?? "ALL"}
              type="button"
              role="tab"
              aria-selected={recordType === option}
              onClick={() => setRecordType(option)}
              className={cn(
                "whitespace-nowrap rounded-[7px] px-3 py-1.5 text-sm font-medium transition-colors",
                recordType === option
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`activity.filter.${option ?? "ALL"}`)}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isRefetching}
          className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-secondary/50 disabled:opacity-60"
        >
          <IconRefresh className={cn("size-4", isRefetching && "animate-spin")} />
          {t("activity.refresh")}
        </button>
      </div>

      {isError ? (
        <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">{t("error")}</p>
      ) : isPending ? (
        <div className="space-y-2">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <Skeleton key={index} className="h-14 rounded-xl" />
          ))}
        </div>
      ) : !events.length ? (
        <p className="rounded-2xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
          {t("activity.empty")}
        </p>
      ) : (
        <>
          <ol className="overflow-hidden rounded-2xl border bg-card">
            {events.map((event) => {
              const time = (
                <time
                  dateTime={event.occurredAt}
                  title={format.dateTime(new Date(event.occurredAt), { dateStyle: "medium", timeStyle: "short" })}
                  className="shrink-0 pt-0.5 text-xs text-muted-foreground tabular-nums"
                >
                  {format.relativeTime(notAfter(event.occurredAt, now), now)}
                </time>
              );
              if (event.operation) {
                return (
                  <li key={event._id} className="border-b px-1 py-0.5 last:border-b-0">
                    <ol>
                      <ActivityRow
                        tab="TEAM"
                        time={time}
                        failed={event.ok === false ? t("activity.failed") : null}
                        entry={{
                          _id: event._id,
                          type: event.type,
                          occurredAt: event.occurredAt,
                          count: 1,
                          amountMinor: event.amountMinor,
                          currency: event.currency,
                          actor: { name: event.actor?.name ?? null, owner: event.operation.owner },
                          ...event.operation,
                        }}
                      />
                    </ol>
                  </li>
                );
              }
              const Icon = ICONS[event.type] ?? FALLBACK[event.recordType];
              const second = detail(event);
              return (
                <li key={event._id} className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0">
                  <Icon className="size-6 shrink-0 text-destructive" aria-hidden="true" />

                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                      <span className="font-medium">{label(event)}</span>
                      {event.repeat && (
                        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                          {t("activity.repeat")}
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                      <span>{who(event)}</span>
                      {second && (
                        <span className="min-w-0 truncate" dir="auto">
                          · {second}
                        </span>
                      )}
                    </p>
                  </div>

                  <time
                    dateTime={event.occurredAt}
                    title={format.dateTime(new Date(event.occurredAt), { dateStyle: "medium", timeStyle: "short" })}
                    className="shrink-0 text-xs text-muted-foreground tabular-nums"
                  >
                    {format.relativeTime(notAfter(event.occurredAt, now), now)}
                  </time>
                </li>
              );
            })}
          </ol>

          {hasNextPage && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-secondary/50 disabled:opacity-60"
              >
                {isFetchingNextPage ? t("activity.loading") : t("activity.more")}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
