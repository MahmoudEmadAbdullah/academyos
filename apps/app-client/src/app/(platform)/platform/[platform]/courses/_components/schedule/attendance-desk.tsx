"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconCalendarOff, IconChevronLeft, IconChevronRight, IconQrcode } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { InstructorTag } from "./instructor-tag";
import { ATTENDANCE_OPEN_BEFORE_MS, type AttendanceDeskRow, useAttendanceDesk } from "../../_hooks/use-attendance";

const cairoDay = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(date);
const shiftDay = (day: string, by: number) => new Date(Date.parse(`${day}T12:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);

export function AttendanceDesk() {
  const t = useTranslations("attendance.desk");
  const ta = useTranslations("attendance");
  const format = useFormatter();
  const { subdomain, can } = usePlatform();
  const editable = can("PLATFORM_ATTENDANCE_EDIT");
  const [today] = useState(() => cairoDay(new Date()));
  const [day, setDay] = useState(today);
  const desk = useAttendanceDesk(day === today ? null : day);
  const enabled = desk.data?.enabled ?? true;

  const dayLabel = format.dateTime(new Date(`${day}T12:00:00Z`), { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const time = (iso: string) => format.dateTime(new Date(iso), { hour: "numeric", minute: "2-digit" });
  const end = (row: AttendanceDeskRow) => new Date(Date.parse(row.session.startsAt) + row.session.durationMin * 60_000).toISOString();

  const action = (row: AttendanceDeskRow) => {
    const href = platformHref(subdomain, `/courses/schedule/${row.session._id}`);
    if (row.phase === "cancelled") return null;
    const online = row.session.mode === "ONLINE";
    if (row.phase === "open" && editable && enabled && !online) {
      return (
        <Button size="sm" nativeButton={false} render={<Link href={`${href}?start=1`} />}>
          <IconQrcode data-icon="inline-start" />
          {t("start")}
        </Button>
      );
    }
    const manual = editable && row.hasRoster && row.attendance === "none" && (row.phase === "ended" || (row.phase === "open" && (!enabled || online)));
    return (
      <Button size="sm" variant="outline" nativeButton={false} render={<Link href={href} />}>
        {manual ? t("manual") : row.phase === "open" && online ? t("follow") : t("view")}
      </Button>
    );
  };

  const status = (row: AttendanceDeskRow) => {
    if (row.phase === "cancelled") return <Badge variant="muted">{t("state.cancelled")}</Badge>;
    if (row.attendance === "closed") return <Badge variant="default">{t("state.closed")}</Badge>;
    if (row.phase === "open") return <Badge variant="success">{t("state.live")}</Badge>;
    if (row.attendance === "open") return <Badge variant="warning">{t("state.recording")}</Badge>;
    if (row.phase === "later") return <Badge variant="muted">{t("state.later", { time: time(new Date(Date.parse(row.session.startsAt) - ATTENDANCE_OPEN_BEFORE_MS).toISOString()) })}</Badge>;
    return row.hasRoster ? <Badge variant="destructive">{t("state.missing")}</Badge> : <Badge variant="muted">{t("state.noRoster")}</Badge>;
  };

  const list = (rows: AttendanceDeskRow[], withDate: boolean) => (
    <ul className="divide-y rounded-2xl border bg-card">
      {rows.map((row) => {
        const taken = row.present + row.late + row.absent + row.excused > 0;
        return (
          <li key={row.session._id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm", row.phase === "open" && "bg-primary/5")}>
            <div className="w-36 shrink-0 whitespace-nowrap tabular-nums">
              {withDate ? (
                <p className="text-xs text-muted-foreground">{format.dateTime(new Date(row.session.startsAt), { weekday: "short", day: "numeric", month: "short" })}</p>
              ) : null}
              <p className="font-medium">
                {time(row.session.startsAt)} – {time(end(row))}
              </p>
            </div>
            <div className="min-w-0 basis-56 flex-1">
              <p className={cn("truncate font-medium", row.phase === "cancelled" && "text-muted-foreground line-through")}>{row.session.title}</p>
              <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <InstructorTag name={row.session.instructor?.name} />
                <span className="min-w-0 truncate text-xs text-muted-foreground">
                  {[row.session.course?.name, row.session.group?.name, row.session.mode === "ONLINE" ? ta("online") : row.session.place]
                    .filter(Boolean)
                    .join(ta("sep"))}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {status(row)}
              {taken ? (
                <>
                  <Badge variant="success">{ta("count.present", { count: row.present + row.late })}</Badge>
                  {row.absent > 0 ? <Badge variant="destructive">{ta("count.absent", { count: row.absent })}</Badge> : null}
                </>
              ) : null}
            </div>
            <div className="ms-auto">{action(row)}</div>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="space-y-5">
      {!enabled ? (
        <Alert>
          <AlertDescription>
            {t("disabled")}{" "}
            {can("PLATFORM_SETTINGS_READ") ? (
              <Link href={platformHref(subdomain, "/settings/general")} className="font-medium underline">
                {t("disabledLink")}
              </Link>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="space-y-3" aria-labelledby="desk-day">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 basis-60 space-y-0.5">
            <h2 id="desk-day" className="text-lg leading-snug font-semibold">
              {day === today ? t("today") : dayLabel}
            </h2>
            {day === today ? <p className="text-sm text-muted-foreground">{dayLabel}</p> : null}
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="icon-sm" aria-label={t("previous")} onClick={() => setDay(shiftDay(day, -1))}>
              <IconChevronRight className="ltr:rotate-180" />
            </Button>
            <Input type="date" value={day} onChange={(event) => event.target.value && setDay(event.target.value)} className="h-8 w-auto" aria-label={t("pickDay")} />
            <Button variant="outline" size="icon-sm" aria-label={t("next")} onClick={() => setDay(shiftDay(day, 1))}>
              <IconChevronLeft className="ltr:rotate-180" />
            </Button>
            {day !== today ? (
              <Button variant="ghost" size="sm" onClick={() => setDay(today)}>
                {t("backToday")}
              </Button>
            ) : null}
          </div>
        </div>

        {desk.isPending ? (
          <Skeleton className="h-32 rounded-2xl" />
        ) : desk.error ? (
          <p className="text-sm text-destructive">{desk.error.message}</p>
        ) : !desk.data.sessions.length ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconCalendarOff className="size-9 text-icon" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-medium">{day === today ? t("emptyToday") : t("emptyDay")}</p>
              <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
            </div>
          </div>
        ) : (
          list(desk.data.sessions, false)
        )}
      </section>

      {desk.data?.missing.length ? (
        <section className="space-y-3" aria-labelledby="desk-missing">
          <div className="space-y-1">
            <h2 id="desk-missing" className="text-lg font-semibold">
              {t("missingTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">{t("missingHint")}</p>
          </div>
          {list(desk.data.missing, true)}
        </section>
      ) : null}
    </div>
  );
}
