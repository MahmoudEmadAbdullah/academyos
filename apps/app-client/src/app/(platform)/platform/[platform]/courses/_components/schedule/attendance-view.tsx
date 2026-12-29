"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { cn } from "cn";
import { IconAlertTriangle, IconArrowRight, IconArrowsMaximize, IconCheck, IconPencil, IconQrcode, IconX } from "@easy-edu/icons";
import { TuitionFlagPill } from "../../../payments/_components/tuition/tuition-flag";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import {
  ATTENDANCE_STATUSES,
  type AttendanceRow,
  type AttendanceState,
  type AttendanceStatus,
  ATTENDANCE_OPEN_BEFORE_MS as OPEN_BEFORE_MS,
  useAttendanceCode,
  useSessionAttendance,
  useSetAttendance,
} from "../../_hooks/use-attendance";
import { AttendanceMark } from "./attendance-mark";
import { InstructorTag } from "./instructor-tag";

const TONE: Record<AttendanceState, "success" | "warning" | "destructive" | "muted" | "default"> = {
  present: "success",
  late: "warning",
  absent: "destructive",
  excused: "default",
  not_started: "muted",
  pending: "muted",
  cancelled: "muted",
  unmarked: "muted",
};

type Filter = "all" | "here" | "missing" | "unpaid";

export function AttendanceView({ sessionId, autoShow = false }: { sessionId: string; autoShow?: boolean }) {
  const t = useTranslations("attendance");
  const format = useFormatter();
  const { subdomain, can } = usePlatform();
  const editable = can("PLATFORM_ATTENDANCE_EDIT");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(timer);
  }, []);

  const [showing, setShowing] = useState(autoShow);
  const sheet = useSessionAttendance(sessionId, true);
  const session = sheet.data?.session;
  const start = session ? Date.parse(session.startsAt) : 0;
  const end = session ? start + session.durationMin * 60_000 : 0;
  const open = Boolean(session && session.status !== "CANCELLED" && now >= start - OPEN_BEFORE_MS && now < end);
  const online = session?.mode === "ONLINE";
  const code = useAttendanceCode(sessionId, showing && open && editable && !online);

  const [selected, setSelected] = useState<string[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const rows = useMemo(() => {
    const all = sheet.data?.rows ?? [];
    if (filter === "here") return all.filter((row) => row.status === "PRESENT" || row.status === "LATE");
    if (filter === "missing") return all.filter((row) => row.status !== "PRESENT" && row.status !== "LATE");
    if (filter === "unpaid") return all.filter((row) => row.tuition);
    return all;
  }, [sheet.data?.rows, filter]);

  const qrBox = useRef<HTMLDivElement>(null);
  const mark = useSetAttendance(sessionId);
  const [marking, setMarking] = useState<string | null>(null);
  const back = platformHref(subdomain, "/students/attendance");

  if (sheet.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (!sheet.data || !session) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border py-16 text-center">
        <p className="text-sm text-muted-foreground">{sheet.error?.message ?? t("loadError")}</p>
        <Button variant="outline" size="sm" nativeButton={false} render={<Link href={back} />}>
          {t("back")}
        </Button>
      </div>
    );
  }

  const { counts } = sheet.data;
  const markable = editable && session.status !== "CANCELLED" && now >= start - 60 * 60_000;
  const expected = sheet.data.rows.filter((row) => row.expected).length;
  const here = counts.present + counts.late;
  const unpaid = sheet.data.rows.filter((row) => row.tuition).length;
  const when = format.dateTime(new Date(session.startsAt), { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });

  return (
    <div className="space-y-4">
      <header className="space-y-2.5">
        <Link href={back} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <IconArrowRight className="size-4 ltr:rotate-180" aria-hidden="true" />
          {t("back")}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{session.title}</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <InstructorTag name={session.instructor?.name} size="md" />
          <span className="text-sm text-muted-foreground">
            {[when, session.course?.name, session.group?.name, session.mode === "ONLINE" ? t("online") : session.place].filter(Boolean).join(t("sep"))}
          </span>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <Badge variant="success">{t("count.present", { count: counts.present })}</Badge>
          <Badge variant="warning">{t("count.late", { count: counts.late })}</Badge>
          <Badge variant="destructive">{t("count.absent", { count: counts.absent })}</Badge>
          <Badge variant="default">{t("count.excused", { count: counts.excused })}</Badge>
          <Badge variant="muted">{t("count.unmarked", { count: counts.unmarked })}</Badge>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <section className="space-y-3 self-start rounded-2xl border bg-card p-4">
          <h2 className="font-semibold">{t("code.title")}</h2>
          {session.status === "CANCELLED" ? (
            <p className="text-sm text-muted-foreground">{t("code.cancelled")}</p>
          ) : online ? (
            <p className="text-sm text-muted-foreground">{t("code.online")}</p>
          ) : !open ? (
            <p className="text-sm text-muted-foreground">
              {now < start ? t("code.opensAt", { time: format.dateTime(new Date(start - OPEN_BEFORE_MS), { hour: "numeric", minute: "2-digit" }) }) : t("code.ended")}
            </p>
          ) : !editable ? (
            <p className="text-sm text-muted-foreground">{t("code.noPermission")}</p>
          ) : !showing ? (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">{t("code.hint")}</p>
              <Button onClick={() => setShowing(true)}>
                <IconQrcode data-icon="inline-start" />
                {t("code.show")}
              </Button>
            </div>
          ) : code.isPending ? (
            <Skeleton className="aspect-square w-full rounded-xl" />
          ) : code.error || !code.data ? (
            <p className="text-sm text-destructive">{code.error?.message ?? t("loadError")}</p>
          ) : (
            <div className="space-y-3">
              <div ref={qrBox} className="flex flex-col items-center justify-center gap-4 rounded-xl bg-white p-3 text-black [&:fullscreen]:p-10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/svg+xml;utf8,${encodeURIComponent(code.data.svg)}`}
                  alt={t("code.alt")}
                  className="aspect-square w-full max-w-[min(80vh,80vw)]"
                />
                <p className="hidden text-center text-3xl font-semibold [:fullscreen_&]:block">
                  {session.title} · {t("count.present", { count: counts.present + counts.late })}
                </p>
              </div>
              <p className="text-xs text-muted-foreground">{t("code.refresh", { seconds: code.data.refreshSec })}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => qrBox.current?.requestFullscreen?.()}>
                  <IconArrowsMaximize data-icon="inline-start" />
                  {t("code.fullscreen")}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShowing(false)}>
                  {t("code.hide")}
                </Button>
              </div>
            </div>
          )}
        </section>

        <section className="min-w-0 space-y-3 rounded-2xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="me-auto font-semibold">{t("roster.title", { count: sheet.data.rows.length })}</h2>
            {unpaid ? (
              <button
                type="button"
                onClick={() => setFilter(filter === "unpaid" ? "all" : "unpaid")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors",
                  filter === "unpaid" ? "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300" : "border-red-500/25 text-red-700 hover:bg-red-500/[0.06] dark:text-red-300",
                )}
              >
                <IconAlertTriangle className="size-3.5" aria-hidden="true" />
                {t("roster.unpaidCount", { count: unpaid })}
              </button>
            ) : null}
            <NativeSelect aria-label={t("roster.filter")} className="h-9 w-auto" value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
              <option value="all">{t("roster.all")}</option>
              <option value="here">{t("roster.here")}</option>
              <option value="missing">{t("roster.missing")}</option>
              {unpaid ? <option value="unpaid">{t("roster.unpaid")}</option> : null}
            </NativeSelect>
          </div>
          {expected ? (
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{t("roster.progress", { here, total: expected })}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{format.number(here / expected, { style: "percent" })}</span>
              </div>
              <div className="flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span className="bg-emerald-500" style={{ width: `${(counts.present / expected) * 100}%` }} />
                <span className="bg-amber-400" style={{ width: `${(counts.late / expected) * 100}%` }} />
                <span className="bg-red-500" style={{ width: `${(counts.absent / expected) * 100}%` }} />
                <span className="bg-sky-400" style={{ width: `${(counts.excused / expected) * 100}%` }} />
              </div>
            </div>
          ) : null}
          {editable && selected.length > 0 && <BulkEdit sessionId={sessionId} selected={selected} onDone={() => setSelected([])} />}
          {mark.error ? <p className="text-sm text-destructive">{mark.error.message}</p> : null}
          {!sheet.data.rows.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{session.group || session.course ? t("roster.empty") : t("roster.open")}</p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {rows.map((row) => (
                <Row
                  key={row.student}
                  row={row}
                  currency={sheet.data.tuitionCurrency}
                  editable={editable}
                  busy={marking === row.student && mark.isPending}
                  onMark={
                    markable && !row.status
                      ? (status) => {
                          setMarking(row.student);
                          mark.mutate({ students: [row.student], status }, { onSettled: () => setMarking(null) });
                        }
                      : null
                  }
                  checked={selected.includes(row.student)}
                  onCheck={(checked) => setSelected((ids) => (checked ? [...ids, row.student] : ids.filter((id) => id !== row.student)))}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Row({
  row,
  currency,
  editable,
  checked,
  onCheck,
  onMark,
  busy,
}: {
  row: AttendanceRow;
  currency: string | null;
  editable: boolean;
  checked: boolean;
  onCheck: (checked: boolean) => void;
  onMark: ((status: AttendanceStatus) => void) | null;
  busy: boolean;
}) {
  const t = useTranslations("attendance");
  const format = useFormatter();
  return (
    <li className={cn("flex items-center gap-3 px-3 py-2 text-sm", row.state === "absent" && "bg-red-500/[0.04]", (row.state === "present" || row.state === "late") && "bg-emerald-500/[0.04]")}>
      {editable && <Checkbox aria-label={t("roster.select", { name: row.name })} checked={checked} onCheckedChange={(value) => onCheck(Boolean(value))} />}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {row.name}
          {!row.expected && <span className="ms-2 text-xs font-normal text-muted-foreground">{t("roster.notExpected")}</span>}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {row.studentCode ? <LtrText>{row.studentCode}</LtrText> : null}
          {row.studentCode && row.phone ? " · " : null}
          {row.phone ? <LtrText>{row.phone}</LtrText> : null}
        </p>
        {row.tuition ? <TuitionFlagPill flag={row.tuition} currency={currency} student={row.student} className="mt-1" /> : null}
      </div>
      {onMark ? (
        <div className="flex shrink-0 items-center gap-1">
          <Button size="icon-sm" variant="outline" disabled={busy} aria-label={t("mark.present", { name: row.name })} onClick={() => onMark("PRESENT")} className="text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-700">
            {busy ? <Spinner /> : <IconCheck stroke={3} />}
          </Button>
          <Button size="icon-sm" variant="outline" disabled={busy} aria-label={t("mark.absent", { name: row.name })} onClick={() => onMark("ABSENT")} className="text-red-600 hover:bg-red-500/10 hover:text-red-700">
            <IconX stroke={3} />
          </Button>
        </div>
      ) : null}
      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <span className="inline-flex items-center gap-1.5">
          <AttendanceMark state={row.state} lateMinutes={row.lateMinutes} />
          <Badge variant={TONE[row.state]}>
            {t(`state.${row.state}`)}
            {row.state === "late" && row.lateMinutes ? ` · ${t("lateBy", { minutes: row.lateMinutes })}` : ""}
          </Badge>
        </span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          {row.checkedInAt ? format.dateTime(new Date(row.checkedInAt), { hour: "numeric", minute: "2-digit" }) : null}
          {row.source ? ` · ${t(`source.${row.source}`)}` : null}
          {row.edited && <IconPencil className="size-3" aria-label={t("edited")} />}
        </span>
      </div>
    </li>
  );
}

function BulkEdit({ sessionId, selected, onDone }: { sessionId: string; selected: string[]; onDone: () => void }) {
  const t = useTranslations("attendance");
  const set = useSetAttendance(sessionId);
  const [status, setStatus] = useState<AttendanceStatus>("PRESENT");
  const [reason, setReason] = useState("");
  return (
    <form
      className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 p-2 text-sm"
      onSubmit={(event) => {
        event.preventDefault();
        set.mutate(
          { students: selected, status, reason: reason.trim() },
          {
            onSuccess: () => {
              setReason("");
              onDone();
            },
          },
        );
      }}
    >
      <span className="font-medium">{t("edit.selected", { count: selected.length })}</span>
      <NativeSelect aria-label={t("edit.status")} className="h-9 w-auto" value={status} onChange={(event) => setStatus(event.target.value as AttendanceStatus)}>
        {ATTENDANCE_STATUSES.map((value) => (
          <option key={value} value={value}>
            {t(`state.${value.toLowerCase()}`)}
          </option>
        ))}
      </NativeSelect>
      <Input aria-label={t("edit.reason")} placeholder={t("edit.reasonHint")} className="h-9 min-w-40 flex-1" maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} />
      <Button type="submit" size="sm" disabled={set.isPending}>
        {set.isPending && <Spinner data-icon="inline-start" />}
        {t("edit.apply")}
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onDone}>
        {t("edit.clear")}
      </Button>
      {set.error && <span className="basis-full text-destructive">{set.error.message}</span>}
    </form>
  );
}
