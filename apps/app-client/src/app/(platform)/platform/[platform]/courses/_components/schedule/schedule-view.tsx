"use client";

import { useMemo, useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import {
  IconBell,
  IconCalendarEvent,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconHourglass,
  IconMapPin,
  IconPlus,
  IconRepeat,
  IconVideo,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { type ClassSession, useClassSessionActions, useClassSessions } from "../../_hooks/use-class-sessions";
import { SessionDialog } from "./session-dialog";
import { SessionStatusDialog } from "./session-status-dialog";

const DAY_MS = 86_400_000;

function weekStart(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 1) % 7));
  return start;
}

const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

export function ScheduleView() {
  const t = useTranslations("schedule");
  const format = useFormatter();
  const confirm = useConfirm();
  const { can } = usePlatform();
  const editable = can("PLATFORM_SCHEDULE_WRITE");
  const now = useNow({ updateInterval: 60_000 });

  const [offset, setOffset] = useState(0);
  const start = useMemo(() => {
    const base = weekStart(new Date());
    base.setDate(base.getDate() + offset * 7);
    return base;
  }, [offset]);
  const end = useMemo(() => new Date(start.getTime() + 7 * DAY_MS), [start]);
  const range = useMemo(() => ({ from: start.toISOString(), to: end.toISOString() }), [start, end]);

  const sessions = useClassSessions(range);
  const { save, remove, cancel, restore, reschedule } = useClassSessionActions();
  const [status, setStatus] = useState<{ session: ClassSession; action: "cancel" | "reschedule" } | null>(null);
  const closeStatus = () => {
    setStatus(null);
    setEditing(null);
  };
  const onStatus = (session: ClassSession, action: "cancel" | "restore" | "reschedule") => {
    if (action === "restore") restore.mutate(session._id, { onSuccess: () => setEditing(null) });
    else setStatus({ session, action });
  };
  const [editing, setEditing] = useState<ClassSession | "new" | null>(null);
  const [defaultStart, setDefaultStart] = useState<string | null>(null);

  const days = useMemo(() => {
    const byDay = new Map<string, ClassSession[]>();
    for (const session of sessions.data ?? []) {
      const key = dayKey(new Date(session.startsAt));
      byDay.set(key, [...(byDay.get(key) ?? []), session]);
    }
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      return { date, items: byDay.get(dayKey(date)) ?? [] };
    });
  }, [sessions.data, start]);

  const todayKey = dayKey(now);
  const time = (iso: string) => format.dateTime(new Date(iso), { hour: "numeric", minute: "2-digit" });
  const rangeLabel = `${format.dateTime(start, { day: "numeric", month: "short" })} – ${format.dateTime(new Date(end.getTime() - DAY_MS), { day: "numeric", month: "short" })}`;
  const total = sessions.data?.length ?? 0;

  const openNew = (day?: Date) => {
    if (!editable) return;
    const at = day ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), 18) : null;
    setDefaultStart(at && at.getTime() > Date.now() ? at.toISOString() : null);
    setEditing("new");
  };

  const destroy = async (session: ClassSession, following: boolean) => {
    const ok = await confirm({
      title: following ? t("deleteFollowingTitle") : t("deleteTitle", { title: session.title }),
      description: following ? t("deleteFollowingHint") : t("deleteHint"),
      confirmLabel: t("delete"),
      destructive: true,
    });
    if (ok) remove.mutate({ id: session._id, following }, { onSuccess: () => setEditing(null) });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button size="icon-sm" variant="ghost" aria-label={t("previousWeek")} onClick={() => setOffset((value) => value - 1)}>
            <IconChevronRight className="size-4 ltr:rotate-180" />
          </Button>
          <p className="min-w-40 text-center text-sm font-medium tabular-nums">{offset === 0 ? t("thisWeek") : rangeLabel}</p>
          <Button size="icon-sm" variant="ghost" aria-label={t("nextWeek")} onClick={() => setOffset((value) => value + 1)}>
            <IconChevronLeft className="size-4 ltr:rotate-180" />
          </Button>
          {offset !== 0 && (
            <Button size="sm" variant="outline" className="ms-2" onClick={() => setOffset(0)}>
              {t("today")}
            </Button>
          )}
        </div>
        {editable && (
          <Button onClick={() => openNew()}>
            <IconPlus data-icon="inline-start" />
            {t("new")}
          </Button>
        )}
      </div>

      {sessions.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : sessions.error ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
          <p className="text-sm text-muted-foreground">{t("loadError")}</p>
          <Button variant="outline" size="sm" onClick={() => sessions.refetch()}>
            {t("retry")}
          </Button>
        </div>
      ) : (
        <>
          <Overview sessions={sessions.data ?? []} now={now} onOpen={editable ? setEditing : undefined} />
          <ol className={cn("grid grid-cols-1 overflow-hidden rounded-2xl border bg-card lg:grid-cols-7", sessions.isPlaceholderData && "opacity-60")}>
            {days.map(({ date, items }) => {
              const key = dayKey(date);
              const today = key === todayKey;
              const past = date.getTime() + DAY_MS <= now.getTime();
              return (
                <li
                  key={key}
                  className={cn(
                    "flex min-h-24 flex-col border-b last:border-b-0 lg:min-h-72 lg:border-b-0 lg:border-s lg:first:border-s-0",
                    today && "bg-primary/5",
                    past && !today && "bg-muted/30",
                  )}
                >
                  <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
                    <p className="flex items-center gap-2.5 lg:flex-col lg:items-start lg:gap-0.5">
                      <span className={cn("text-sm font-semibold", today && "text-primary")}>{format.dateTime(date, { weekday: "long" })}</span>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                        {format.dateTime(date, { day: "numeric", month: "short" })}
                        {today && <span className="rounded-full bg-primary px-1.5 py-px text-[10px] font-semibold text-primary-foreground">{t("today")}</span>}
                      </span>
                    </p>
                    {editable && !past && (
                      <Button size="icon-xs" variant="ghost" aria-label={t("addOn", { day: format.dateTime(date, { weekday: "long" }) })} onClick={() => openNew(date)}>
                        <IconPlus />
                      </Button>
                    )}
                  </div>
                  {items.length === 0 && <p className="hidden flex-1 items-center justify-center text-xs text-muted-foreground/50 lg:flex">{t("free")}</p>}
                  <ul className={cn("flex flex-col gap-2 p-2", items.length === 0 && "hidden")}>
                    {items.map((session) => {
                      const startMs = Date.parse(session.startsAt);
                      const cancelled = session.status === "CANCELLED";
                      const live = !cancelled && startMs <= now.getTime() && now.getTime() < startMs + session.durationMin * 60_000;
                      const done = startMs + session.durationMin * 60_000 <= now.getTime();
                      return (
                        <li key={session._id}>
                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => setEditing(session)}
                            style={session.group?.extra ? { borderInlineStartColor: session.group.extra } : undefined}
                            className={cn(
                              "flex w-full flex-col gap-1 rounded-xl border border-s-[3px] p-2.5 text-start text-xs shadow-xs transition-all enabled:hover:-translate-y-px enabled:hover:shadow-md",
                              session.mode === "ONLINE" ? "border-s-primary bg-primary/[0.04]" : "border-s-success bg-success/[0.05]",
                              live && "ring-2 ring-primary/40",
                              (done || cancelled) && "opacity-55",
                              cancelled && "border-s-muted-foreground bg-muted/40",
                            )}
                          >
                            <span className="flex items-center justify-between gap-2 font-semibold tabular-nums">
                              {time(session.startsAt)}
                              <span className="flex items-center gap-1 text-muted-foreground">
                                {session.repeating && <IconRepeat className="size-3.5" aria-label={t("repeating")} />}
                                {session.remind && <IconBell className="size-3.5" aria-label={t("remindOn")} />}
                                {session.mode === "ONLINE" ? <IconVideo className="size-3.5" aria-label={t("online")} /> : <IconMapPin className="size-3.5" aria-label={t("inPerson")} />}
                              </span>
                            </span>
                            <span className={cn("line-clamp-2 text-sm font-medium", cancelled && "line-through")}>{session.title}</span>
                            {cancelled && (
                              <span className="font-semibold text-destructive">
                                {t("status.cancelled")}
                                {session.cancelReason ? ` — ${session.cancelReason}` : ""}
                              </span>
                            )}
                            {session.rescheduledFrom && <span className="text-muted-foreground">{t("status.replacement")}</span>}
                            <span className="truncate text-muted-foreground">
                              {[session.course?.name, session.group?.name].filter(Boolean).join(" · ") || t("everyone")}
                            </span>
                            {live && <span className="font-semibold text-primary">{t("live")}</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
          </ol>

          {total === 0 && (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <IconCalendarEvent className="size-9 text-icon" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-medium">{t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
              </div>
            </div>
          )}
        </>
      )}

      <SessionDialog
        open={editing !== null}
        initial={editing === "new" ? null : editing}
        defaultStart={defaultStart}
        pending={save.isPending || remove.isPending}
        error={save.error?.message ?? remove.error?.message}
        onClose={() => {
          save.reset();
          remove.reset();
          setEditing(null);
        }}
        onSubmit={(input) => save.mutate(input, { onSuccess: () => setEditing(null) })}
        onDelete={destroy}
        onStatus={editable ? onStatus : undefined}
      />

      <SessionStatusDialog
        session={status?.session ?? null}
        action={status?.action ?? null}
        pending={cancel.isPending || reschedule.isPending}
        error={cancel.error?.message ?? reschedule.error?.message}
        onClose={() => {
          cancel.reset();
          reschedule.reset();
          setStatus(null);
        }}
        onCancel={(reason) =>
          status && cancel.mutate({ id: status.session._id, reason }, { onSuccess: closeStatus })
        }
        onReschedule={(startsAt, reason) =>
          status &&
          reschedule.mutate({ id: status.session._id, startsAt, reason }, { onSuccess: closeStatus })
        }
      />
    </div>
  );
}

function Overview({ sessions, now, onOpen }: { sessions: ClassSession[]; now: Date; onOpen?: (session: ClassSession) => void }) {
  const t = useTranslations("schedule");
  const format = useFormatter();
  const at = now.getTime();
  const next = sessions.find((session) => session.status !== "CANCELLED" && Date.parse(session.startsAt) + session.durationMin * 60_000 > at) ?? null;
  const minutes = sessions.reduce((sum, session) => sum + session.durationMin, 0);
  const reminders = sessions.filter((session) => session.remind).length;
  const live = next ? Date.parse(next.startsAt) <= at : false;

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
      <div className="relative col-span-3 overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/[0.09] via-card to-card p-5 lg:col-span-1">
        <p className={cn("flex items-center gap-2 text-xs font-semibold", live ? "text-destructive" : "text-primary")}>
          {live && <span className="size-2 animate-pulse rounded-full bg-destructive" aria-hidden="true" />}
          {live ? t("live") : t("nextUp")}
        </p>
        {next ? (
          <button type="button" disabled={!onOpen} onClick={() => onOpen?.(next)} className="mt-2 block w-full text-start">
            <p className="line-clamp-1 text-lg font-semibold">{next.title}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <IconClock className="size-4" aria-hidden="true" />
                {format.dateTime(new Date(next.startsAt), { weekday: "long", hour: "numeric", minute: "2-digit" })}
              </span>
              {!live && <span className="font-medium text-foreground">{format.relativeTime(new Date(next.startsAt), now)}</span>}
              <span className="flex items-center gap-1.5">
                {next.mode === "ONLINE" ? <IconVideo className="size-4" aria-hidden="true" /> : <IconMapPin className="size-4" aria-hidden="true" />}
                {next.mode === "ONLINE" ? t("online") : (next.place ?? t("inPerson"))}
              </span>
            </p>
          </button>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">{t("nothingNext")}</p>
        )}
      </div>
      <Stat icon={IconCalendarEvent} label={t("stats.sessions")} value={String(sessions.length)} />
      <Stat icon={IconHourglass} label={t("stats.hours")} value={t("stats.hoursValue", { hours: Math.round((minutes / 60) * 10) / 10 })} />
      <Stat icon={IconBell} label={t("stats.reminders")} value={`${reminders} / ${sessions.length}`} />
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof IconBell; label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-2 rounded-2xl border bg-card p-3 sm:gap-3 sm:p-4">
      <span className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
        <Icon className="hidden size-6 shrink-0 text-icon sm:block" aria-hidden="true" />
        {label}
      </span>
      <span className="text-lg font-semibold tabular-nums sm:text-2xl">{value}</span>
    </div>
  );
}
