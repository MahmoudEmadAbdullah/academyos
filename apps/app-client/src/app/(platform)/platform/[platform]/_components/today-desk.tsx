"use client";

import { useState } from "react";
import Link from "next/link";
import {
  IconBuildingBank,
  IconCalendarEvent,
  IconChecklist,
  IconClipboardCheck,
  IconDevices,
  IconMessageStar,
  IconReceipt,
  IconScan,
  IconSpeakerphone,
  IconUserHeart,
  type TablerIcon,
} from "@easy-edu/icons";
import { useFormatter, useNow, useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { IconBadge } from "@/components/custom/icon-badge";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useNavCounts } from "@/hooks/platforms/use-nav-alerts";
import type { NavCounts } from "@/lib/queries/shell-queries";
import { platformHref } from "@/lib/utils/platform-path";

import {
  type TodaySession,
  type TodayTasks,
  useTodayDesk,
} from "../_hooks/use-today-desk";

type TaskKey = keyof TodayTasks | Exclude<keyof NavCounts, "guardianRequests">;

const TASKS: {
  key: TaskKey;
  icon: TablerIcon;
  href: string;
  from: "desk" | "nav";
  urgent?: boolean;
}[] = [
  {
    key: "cashCloses",
    icon: IconBuildingBank,
    href: "/payments/cash",
    from: "nav",
    urgent: true,
  },
  {
    key: "paymentsReview",
    icon: IconReceipt,
    href: "/payments/review",
    from: "nav",
    urgent: true,
  },
  {
    key: "attendanceMissing",
    icon: IconChecklist,
    href: "/students/attendance",
    from: "desk",
  },
  { key: "toGrade", icon: IconClipboardCheck, href: "/exams", from: "desk" },
  { key: "paperReview", icon: IconScan, href: "/paper/review", from: "nav" },
  { key: "resultsReady", icon: IconSpeakerphone, href: "/exams", from: "desk" },
  {
    key: "guardianRequests",
    icon: IconUserHeart,
    href: "/students/guardians",
    from: "desk",
  },
  {
    key: "sharingAlerts",
    icon: IconDevices,
    href: "/students/sharing",
    from: "nav",
  },
  {
    key: "courseReviews",
    icon: IconMessageStar,
    href: "/courses/reviews",
    from: "nav",
  },
];

const SESSIONS_SHOWN = 6;

const ATTENDANCE_TONE = {
  none: "muted",
  open: "warning",
  closed: "success",
} as const;

export function TodayDesk({ subdomain }: { subdomain: string }) {
  const t = useTranslations("overview.today");
  const format = useFormatter();
  const { can } = usePlatform();
  const desk = useTodayDesk();
  const nav = useNavCounts();
  const now = useNow({ updateInterval: 60_000 });
  const [allSessions, setAllSessions] = useState(false);

  if (desk.isPending) return <Skeleton className="h-40 rounded-2xl" />;
  if (desk.error || !desk.data) return null;
  const { sessions, tasks } = desk.data;
  const countOf = (task: (typeof TASKS)[number]) =>
    (task.from === "desk"
      ? tasks[task.key as keyof TodayTasks]
      : nav.data?.[task.key as keyof NavCounts]) ?? 0;
  const pending = TASKS.filter((task) => countOf(task) > 0);
  if (sessions === null && !pending.length) return null;
  const openSheet = can("PLATFORM_ATTENDANCE_READ");
  const at = now.getTime();
  const ended = (session: { startsAt: string; durationMin: number }) =>
    new Date(session.startsAt).getTime() + session.durationMin * 60_000 <= at;
  const shown = !sessions
    ? []
    : allSessions || sessions.length <= SESSIONS_SHOWN
      ? sessions
      : [
          ...sessions.filter((session) => !ended(session)),
          ...sessions.filter(ended).reverse(),
        ].slice(0, SESSIONS_SHOWN);

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">{t("title")}</h2>
        <span className="text-xs text-muted-foreground">
          {format.dateTime(new Date(), {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0">
          {sessions === null ? null : sessions.length ? (
            <>
              <ul className="divide-y rounded-xl border">
                {shown.map((session) => {
                  const row = (
                    <>
                      <span className="w-16 shrink-0">
                        <span
                          className="block font-medium tabular-nums"
                          dir="ltr"
                        >
                          {format.dateTime(new Date(session.startsAt), {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </span>
                        <Phase session={session} now={now} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={
                            session.cancelled
                              ? "block truncate text-muted-foreground line-through"
                              : "block truncate"
                          }
                        >
                          {session.title}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {session.online ? t("online") : session.place || "—"}{" "}
                          · {t("minutes", { count: session.durationMin })}
                        </span>
                      </span>
                      {session.cancelled ? (
                        <Badge variant="muted">{t("cancelled")}</Badge>
                      ) : (
                        <Badge variant={ATTENDANCE_TONE[session.attendance]}>
                          {session.attendance === "none"
                            ? t("attendance.none")
                            : t(`attendance.${session.attendance}`, {
                                present: session.present,
                                absent: session.absent,
                              })}
                        </Badge>
                      )}
                    </>
                  );
                  return (
                    <li key={session._id}>
                      {openSheet && !session.cancelled ? (
                        <Link
                          href={platformHref(
                            subdomain,
                            `/courses/schedule/${session._id}`,
                          )}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted/40"
                        >
                          {row}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3 px-4 py-2.5 text-sm">
                          {row}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {sessions.length > SESSIONS_SHOWN ? (
                <button
                  type="button"
                  onClick={() => setAllSessions((value) => !value)}
                  className="mt-2 text-xs font-medium text-primary hover:underline"
                >
                  {allSessions
                    ? t("fewerSessions")
                    : t("allSessions", { count: sessions.length })}
                </button>
              ) : null}
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-8 text-center">
              <IconBadge icon={IconCalendarEvent} size="lg" />
              <p className="text-sm text-muted-foreground">{t("noSessions")}</p>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium">{t("tasksTitle")}</h3>
          {pending.length ? (
            <ul className="space-y-2">
              {pending.map((task) => (
                <li key={task.key}>
                  <Link
                    href={platformHref(subdomain, task.href)}
                    className="flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm hover:bg-muted/40"
                  >
                    <IconBadge icon={task.icon} />
                    <span className="min-w-0 flex-1">
                      {t(`tasks.${task.key}`, { count: countOf(task) })}
                    </span>
                    <span
                      className={
                        task.urgent
                          ? "shrink-0 text-xs font-semibold text-primary"
                          : "shrink-0 text-xs text-muted-foreground"
                      }
                    >
                      {t(`go.${task.key}`)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
              {t("noTasks")}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function Phase({ session, now }: { session: TodaySession; now: Date }) {
  const t = useTranslations("overview.today");
  if (session.cancelled) return null;
  const start = new Date(session.startsAt).getTime();
  const end = start + session.durationMin * 60_000;
  const at = now.getTime();
  if (at >= start && at < end) {
    return (
      <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-success">
        <span className="size-1.5 rounded-full bg-success motion-safe:animate-pulse" />
        {t("phase.live")}
      </span>
    );
  }
  const minutes = Math.round((start - at) / 60_000);
  if (minutes > 0 && minutes <= 60)
    return (
      <span className="mt-0.5 block text-[11px] font-medium text-warning">
        {t("phase.soon", { count: minutes })}
      </span>
    );
  if (at >= end)
    return (
      <span className="mt-0.5 block text-[11px] text-muted-foreground">
        {t("phase.ended")}
      </span>
    );
  return null;
}
