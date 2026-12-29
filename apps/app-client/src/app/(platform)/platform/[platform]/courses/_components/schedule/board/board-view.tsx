"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  IconAlertTriangle,
  IconArrowsMaximize,
  IconCalendarEvent,
  IconClock,
  IconMapPin,
  IconUsers,
  IconVideo,
  IconLayoutSidebar,
  IconPlus,
  IconSettings,
  IconUpload,
  IconX,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { ApiError } from "@/lib/apis/graphql-client";

import { useStudentGroups } from "../../../../students/_hooks/use-access";
import { useInstructors } from "../../../_hooks/use-instructors";
import { usePlatformCourses } from "../../../_hooks/use-platform-courses";
import { useRooms } from "../../../_hooks/use-schedule-templates";
import {
  type BoardDemand,
  type BoardEntry,
  type ScheduleBoard,
  useScheduleBoard,
  useScheduleBoardActions,
  useScheduleTerms,
} from "../../../_hooks/use-schedule-board";
import {
  blockingKinds,
  clock,
  distinctColor,
  entryColor,
  dayName,
  durationLabel,
  minutesOf,
  orderedDays,
  rowsOf,
  timeOf,
  freeSegments,
  type EntryShape,
} from "./board-math";
import { NewRoomDialog } from "./room-dialog";
import { EntryDialog, type EntryDraft } from "./entry-dialog";
import { BoardWall } from "./board-wall";
import { PrintMenu } from "./print-menu";
import { BoardSettingsDialog } from "./settings-dialog";
import { NewTermDialog } from "./term-dialog";
import { useTermLabel } from "./term-label";

type View = "room" | "instructor" | "group" | "week" | "free";
type Focused = Exclude<View, "week" | "free">;
type Column = {
  key: string;
  label: string;
  sub?: string | null;
  room: string | null;
  online?: boolean;
};
type Names = {
  course: Map<string, string>;
  instructor: Map<string, string>;
  group: Map<string, string>;
  room: Map<string, string>;
};

function tick(time: string, locale: string): string {
  const [h, m] = time.split(":").map(Number);
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" })
    .formatToParts(new Date(Date.UTC(2000, 0, 1, h, m)))
    .filter((part) => part.type === "hour" || part.type === "minute" || part.type === "literal")
    .map((part) => part.value)
    .join("")
    .trim();
}

export function BoardView() {
  const t = useTranslations("schedule.board");
  const tt = useTranslations("schedule.terms");
  const locale = useLocale();
  const { can } = usePlatform();
  const canAdmin = can("PLATFORM_SCHEDULE_MANAGE");
  const rooms = useRooms();
  const termLabel = useTermLabel();
  const [boardId, setBoardId] = useState<string | null>(useSearchParams().get("board"));
  const board = useScheduleBoard(boardId);
  const terms = useScheduleTerms();
  const canManage = canAdmin && !board.data?.readOnly;
  const actions = useScheduleBoardActions(board.data);
  const courses = usePlatformCourses({ limit: 100 });
  const instructors = useInstructors();
  const groups = useStudentGroups();

  const [view, setView] = useState<View>("week");
  const [focus, setFocus] = useState<Partial<Record<Focused, string>>>({});
  const [draft, setDraft] = useState<EntryDraft | null>(null);
  const [dialog, setDialog] = useState<"settings" | "room" | "term" | null>(
    null,
  );
  const [full, setFull] = useState(false);
  const [layout, setLayout] = useState<"grid" | "bands">("grid");
  const [side, setSide] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem("ee.board.layout") === "bands") setLayout("bands");
    } catch {
    }
  }, []);
  const pickLayout = (next: "grid" | "bands") => {
    setLayout(next);
    try {
      localStorage.setItem("ee.board.layout", next);
    } catch {
    }
  };
  useEffect(() => {
    if (!full || draft || dialog) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [full, draft, dialog]);
  useEffect(() => {
    if (!full) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [full]);
  const [dragging, setDragging] = useState<{
    entry?: BoardEntry;
    demand?: BoardDemand;
  } | null>(null);
  const [hover, setHover] = useState<{ key: string; ok: boolean } | null>(null);
  const [notice, setNotice] = useState<{
    tone: "ok" | "bad";
    text: string;
  } | null>(null);

  const data = board.data;
  const roomList = useMemo(() => rooms.data ?? [], [rooms.data]);
  const names: Names = useMemo(
    () => ({
      course: new Map(
        (courses.data?.data ?? []).map((row) => [row._id, row.title]),
      ),
      instructor: new Map(
        (instructors.data ?? []).map((row) => [row._id, row.name]),
      ),
      group: new Map((groups.data ?? []).map((row) => [row._id, row.name])),
      room: new Map(roomList.map((row) => [row._id, row.name])),
    }),
    [courses.data, instructors.data, groups.data, roomList],
  );

  if (rooms.isPending || board.isPending)
    return <Skeleton className="h-[560px] rounded-2xl" />;
  if (!data)
    return <p className="text-sm text-destructive">{board.error?.message}</p>;

  const days = orderedDays(data.settings.workDays);
  const rows = rowsOf(data.settings);
  const R = rows.length;
  const problemIds = new Set(
    data.problems
      .filter((row) => row.issues.some((issue) => issue.severity === "block"))
      .map((row) => row.entry),
  );
  const courseName = (entry: BoardEntry) =>
    (entry.course && names.course.get(entry.course)) || entry.title;
  const endOf = (entry: BoardEntry) =>
    timeOf(minutesOf(entry.start) + entry.durationMin);
  const shape = (entry: BoardEntry): EntryShape => ({
    ...entry,
    room: entry.mode === "ONLINE" ? null : entry.room,
  });
  const others = data.entries.map(shape);
  const breakRow = (time: string) =>
    data.settings.breaks.some(
      (row) =>
        minutesOf(time) >= minutesOf(row.start) &&
        minutesOf(time) < minutesOf(row.end),
    );
  const roomKey = (entry: BoardEntry) =>
    entry.mode === "ONLINE" ? "online" : (entry.room ?? "online");

  const options: Record<Focused, { key: string; label: string }[]> = {
    room: [
      ...(roomList).map((room) => ({
        key: room._id,
        label: room.name,
      })),
      { key: "online", label: t("online") },
    ],
    instructor: (instructors.data ?? []).map((row) => ({
      key: row._id,
      label: row.name,
    })),
    group: (groups.data ?? []).map((row) => ({
      key: row._id,
      label: row.name,
    })),
  };
  const selected =
    view === "week" || view === "free"
      ? null
      : (focus[view] ?? options[view][0]?.key ?? null);
  const stacked = true;
  const timeCol = 2;
  const firstCol = 3;
  const blocks: (number | null)[] = days;
  const addColumn = view === "week" && canManage;

  const allRooms: Column[] = [
    ...(roomList).map((room) => ({
      key: room._id,
      label: room.name,
      sub: room.capacity ? String(room.capacity) : null,
      room: room._id,
    })),
    { key: "online", label: t("online"), room: null, online: true },
  ];
  const columns: Column[] =
    view === "room"
      ? allRooms.filter((column) => column.key === selected)
      : view === "free"
        ? allRooms.filter((column) => !column.online)
        : allRooms;

  const visible = data.entries.filter((row) => {
    if (!days.includes(row.weekday) || view === "free") return false;
    if (view === "room") return roomKey(row) === selected;
    if (view === "instructor") return row.instructor === selected;
    if (view === "group") return row.group === selected;
    return true;
  });
  const columnOf = (entry: BoardEntry) => roomKey(entry);

  const slotOf = (column: Column, block: number | null) => ({
    weekday: block!,
    room: column.online ? null : column.room,
    online: Boolean(column.online),
  });

  const fail = (error: unknown) => {
    if (error instanceof ApiError && error.code === "SCHEDULE_BOARD_STALE") {
      void actions.reload();
      setNotice({ tone: "bad", text: t("stale") });
    } else setNotice({ tone: "bad", text: (error as Error).message });
  };

  const newDraft = (
    slot: ReturnType<typeof slotOf>,
    time: string,
    extra: Partial<BoardEntry> = {},
  ): EntryDraft => ({
    entry: {
      weekday: slot.weekday,
      start: time,
      durationMin: data.settings.defaultDurationMin,
      mode:
        slot.online || (!roomList.length && slot.room === undefined)
          ? "ONLINE"
          : "IN_PERSON",
      room: slot.room ?? null,
      instructor: view === "instructor" ? selected : undefined,
      group: view === "group" ? selected : undefined,
      ...extra,
    },
  });

  const drop = (slot: ReturnType<typeof slotOf>, time: string) => {
    const current = dragging;
    setDragging(null);
    setHover(null);
    if (!current) return;
    if (current.demand) {
      setDraft(
        newDraft(slot, time, {
          course: current.demand.course,
          group: current.demand.group,
        }),
      );
      return;
    }
    const entry = current.entry!;
    const online =
      slot.room === undefined ? entry.mode === "ONLINE" : slot.online;
    const room = slot.room === undefined ? entry.room : slot.room;
    if (
      (entry.once && entry.weekday !== slot.weekday) ||
      (online && !entry.url)
    ) {
      setDraft({
        id: entry._id,
        entry: {
          ...entry,
          start: time,
          weekday: slot.weekday,
          room: online ? null : room,
          mode: online ? "ONLINE" : "IN_PERSON",
        },
      });
      return;
    }
    actions.saveEntry.mutate(
      {
        entry: entry._id,
        input: {
          weekday: slot.weekday,
          start: time,
          durationMin: entry.durationMin,
          mode: online ? "ONLINE" : "IN_PERSON",
          room: online ? null : room,
          url: online ? entry.url : null,
          course: entry.course,
          instructor: entry.instructor,
          group: entry.group,
          title: entry.title,
          notes: entry.notes,
          once: entry.once,
        },
      },
      { onError: fail, onSuccess: () => setNotice(null) },
    );
  };

  const statusKey =
    data.dirty && data.status === "PUBLISHED" ? "dirty" : data.status;
  const term = data.startsOn && data.endsOn ? termLabel.range(data) : null;
  const termRows = [...(terms.data?.terms ?? [])].sort((a, b) => (b.startsOn ?? "9999").localeCompare(a.startsOn ?? "9999"));
  if (!termRows.some((row) => row._id === data._id)) termRows.unshift({ ...data, entries: data.entries.length, instructors: 0, sessions: 0, held: 0 });
  const pending = data.demand.filter(
    (row) =>
      data.entries.filter((entry) => !entry.once && entry.course === row.course && entry.group === row.group).length <
      row.sessions,
  ).length;
  const today = new Date().getDay();
  const dayEntries = data.entries.filter((row) => row.weekday === today);
  const teachersToday = [
    ...new Set(
      dayEntries.map((row) => row.instructor).filter(Boolean) as string[],
    ),
  ].map((id) => {
    const mine = dayEntries
      .filter((row) => row.instructor === id)
      .sort((a, b) => minutesOf(a.start) - minutesOf(b.start));
    return {
      id,
      name: names.instructor.get(id) ?? "—",
      minutes: mine.reduce((sum, row) => sum + row.durationMin, 0),
      from: mine[0].start,
      to: endOf(mine[mine.length - 1]),
    };
  });
  const chip = (on: boolean) =>
    cn(
      "rounded-full border px-3 py-1 text-[12.5px] whitespace-nowrap transition-colors",
      on
        ? "border-primary bg-primary font-medium text-primary-foreground"
        : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
    );
  const line = (time: string) =>
    minutesOf(time) % 60 === 0
      ? "border-t"
      : "border-t border-dashed border-t-border/50";
  const separator = "border-t-2 border-t-foreground/30";
  const currentLabel =
    selected && view !== "week" && view !== "free"
      ? (options[view].find((row) => row.key === selected)?.label ?? "")
      : t("allRooms");

  return (
    <div className="space-y-3">
      {notice ? (
        <Alert
          variant={notice.tone === "bad" ? "destructive" : "default"}
          className={cn(full && "fixed inset-x-0 top-3 z-[60] mx-auto w-fit max-w-[min(42rem,calc(100vw-2rem))] shadow-lg")}
        >
          <AlertDescription>{notice.text}</AlertDescription>
        </Alert>
      ) : null}

      <div className="overflow-hidden rounded-[18px] border bg-card shadow-[0_30px_60px_-40px_rgb(20_30_80/0.45)]">
        <div className="flex flex-wrap items-center gap-2.5 border-b px-4 py-3">
          <b className="text-base">{t("title")}</b>
          <NativeSelect
            value={data._id}
            onChange={(event) => {
              if (event.target.value === "__new") {
                setDialog("term");
                return;
              }
              setBoardId(event.target.value);
              setFocus({});
              setNotice(null);
            }}
            className="h-8 w-auto min-w-44 max-w-64 rounded-full text-[13px]"
            aria-label={tt("term")}
          >
            {termRows.map((row) => (
              <option key={row._id} value={row._id}>
                {termLabel(row)} · {tt(`state.${row.state}`)}
              </option>
            ))}
            {canAdmin ? <option value="__new">{tt("newOption")}</option> : null}
          </NativeSelect>
          <span className="rounded-full border px-3 py-1 text-[12.5px] whitespace-nowrap">
            {term && data.name ? `${term} — ` : ""}
            {data.readOnly ? tt("state.ended") : t(`status.${statusKey}`)}
          </span>
          <span className="flex-1" />
          {problemIds.size ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-destructive/12 px-2.5 py-0.5 text-xs font-semibold text-destructive">
              <IconAlertTriangle className="size-3.5" />
              {t("problems", { count: problemIds.size })}
            </span>
          ) : null}
          <Button variant="outline" size="sm" onClick={() => setFull(true)}>
            <IconArrowsMaximize />
            {t("focus")}
          </Button>
          {canManage ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDialog("settings")}
            >
              <IconSettings />
              {t("settings")}
            </Button>
          ) : null}
          <PrintMenu
            board={data}
            names={names}
            rooms={roomList}
            current={
              view === "week" || view === "free" || !selected
                ? null
                : {
                    label: currentLabel,
                    entries: visible,
                    hide: view === "room" ? null : view,
                    room: view === "room" ? selected : null,
                  }
            }
          />
          {canManage ? (
            <Button
              size="sm"
              disabled={
                actions.publish.isPending ||
                problemIds.size > 0 ||
                (!data.entries.length && !data.version) ||
                (data.status === "PUBLISHED" && !data.dirty)
              }
              onClick={() => {
                if (!data.startsOn || !data.endsOn) {
                  setNotice({ tone: "bad", text: t("needTerm") });
                  setDialog("settings");
                  return;
                }
                actions.publish.mutate(undefined, {
                  onSuccess: (result) =>
                    setNotice({
                      tone: "ok",
                      text: t("published", { count: result.created }),
                    }),
                  onError: fail,
                });
              }}
            >
              {actions.publish.isPending ? (
                <Spinner className="size-3.5" />
              ) : (
                <IconUpload />
              )}
              {actions.publish.isPending ? t("publishing") : t("publish")}
            </Button>
          ) : null}
        </div>

        {data.readOnly ? (
          <div className="flex flex-wrap items-center gap-3 border-b bg-muted/50 px-4 py-2.5 text-sm">
            <span className="min-w-0 flex-1">
              <b>{tt("endedTitle", { name: termLabel(data) })}</b>{" "}
              <span className="text-muted-foreground">{tt("endedText")}</span>
            </span>
            {canAdmin ? (
              <Button size="sm" variant="outline" onClick={() => setDialog("term")}>
                <IconPlus />
                {tt("startFrom")}
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2.5 border-b px-4 py-2">
          {(["week", "room", "instructor", "group", "free"] as const).map(
            (key) => (
              <button
                key={key}
                type="button"
                onClick={() => setView(key)}
                className={chip(view === key)}
              >
                {key === "week" || key === "free"
                  ? t(`view.${key}`)
                  : `${t("view.label")} ${t(`view.${key}`)}`}
              </button>
            ),
          )}
          {view !== "week" && view !== "free" ? (
            <NativeSelect
              value={selected ?? ""}
              onChange={(event) =>
                setFocus({ ...focus, [view]: event.target.value })
              }
              className="h-8 w-auto min-w-44 rounded-full text-[13px]"
              aria-label={t(`view.${view}`)}
            >
              {options[view].map((row) => (
                <option key={row.key} value={row.key}>
                  {row.label}
                </option>
              ))}
            </NativeSelect>
          ) : null}
          {view !== "week" && view !== "free" && selected ? (
            <span className="text-[12.5px] text-muted-foreground">
              {t("sessionsCount", { count: visible.length })}
            </span>
          ) : null}
          <span className="flex-1" />
          <button
            type="button"
            aria-pressed={side}
            onClick={() => setSide((value) => !value)}
            className={cn(chip(side), "inline-flex items-center gap-1.5")}
          >
            <IconLayoutSidebar className="size-3.5" />
            {t("pending")}
            {pending > 0 ? (
              <span
                className={cn(
                  "rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                  side ? "bg-background/20" : "bg-primary text-primary-foreground",
                )}
              >
                {new Intl.NumberFormat(locale === "en" ? "en-GB" : "ar-EG").format(pending)}
              </span>
            ) : null}
          </button>
          <div className="inline-flex rounded-full border p-0.5 text-[12.5px]" role="radiogroup" aria-label={t("layout.label")}>
            {(["grid", "bands"] as const).map((key) => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={layout === key}
                onClick={() => pickLayout(key)}
                title={t(`layout.${key}Hint`)}
                className={cn(
                  "rounded-full px-3 py-1 transition-colors",
                  layout === key ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:bg-muted",
                )}
              >
                {t(`layout.${key}`)}
              </button>
            ))}
          </div>
        </div>

        <div className={cn("grid grid-cols-1", side && "lg:grid-cols-[250px_minmax(0,1fr)]")}>
          {side ? (
          <aside className="grid content-start gap-2.5 border-b bg-muted/40 p-3.5 lg:border-b-0 lg:border-e">
            <Pending
              board={data}
              names={names}
              canManage={canManage}
              onDrag={(demand) => setDragging(demand ? { demand } : null)}
              onError={fail}
            />
            <h4 className="mt-1.5 text-[13px] font-medium text-muted-foreground">
              {t("teachersToday")}
            </h4>
            {teachersToday.length ? (
              <ul className="grid gap-1 text-[12.5px]">
                {teachersToday.map((row) => (
                  <li key={row.id} className="flex items-start gap-1.5">
                    <i
                      className="mt-1.5 size-2.5 shrink-0 rounded-[3px]"
                      style={{
                        background: distinctColor(row.id, [
                          ...names.instructor.keys(),
                        ]),
                      }}
                    />
                    <button
                      type="button"
                      className="text-start hover:underline"
                      onClick={() => {
                        setView("instructor");
                        setFocus({ ...focus, instructor: row.id });
                      }}
                    >
                      {row.name} —{" "}
                      {t("teacherLine", {
                        hours: durationLabel(row.minutes, locale),
                        from: clock(row.from, locale),
                        to: clock(row.to, locale),
                      })}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12.5px] text-muted-foreground">
                {t("noTeachersToday")}
              </p>
            )}
          </aside>
          ) : null}

          <div className="max-h-[78vh] min-w-0 overflow-auto">
            {!roomList.length && canAdmin ? (
              <div className="flex flex-wrap items-center gap-3 border-b bg-primary/5 px-4 py-3 text-sm">
                <span className="min-w-0 flex-1">
                  <b className="block">{t("noRooms.title")}</b>
                  <span className="text-muted-foreground">
                    {t("noRooms.text")}
                  </span>
                </span>
                <Button size="sm" onClick={() => setDialog("room")}>
                  <IconPlus />
                  {t("noRooms.cta")}
                </Button>
              </div>
            ) : null}
            {view !== "week" && view !== "free" && !selected ? (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                {t("pickFirst")}
              </p>
            ) : layout === "bands" ? (
              <BoardWall
                inline
                freeOnly={view === "free"}
                showFree={view === "week" || view === "room" || view === "free"}
                board={data}
                entries={view === "free" ? data.entries : visible}
                rooms={
                  view === "room"
                    ? roomList.filter((room) => room._id === selected)
                    : (roomList)
                }
                names={names}
                title={currentLabel}
                term={term}
                onOpen={canManage ? (entry) => setDraft({ entry, id: entry._id }) : null}
                onAdd={
                  canManage
                    ? (weekday, room, start) => setDraft(newDraft({ weekday, room, online: false }, start))
                    : null
                }
                onClose={() => undefined}
              />
            ) : (
              <div
                className="relative grid"
                style={{
                  gridTemplateColumns: `${stacked ? "84px " : ""}64px repeat(${Math.max(columns.length, 1)}, minmax(130px, 1fr))${addColumn ? " 96px" : ""}`,
                  gridTemplateRows: `46px repeat(${blocks.length * R}, 28px)`,
                  minWidth:
                    (stacked ? 84 : 0) +
                    64 +
                    Math.max(columns.length, 1) * 130 +
                    (addColumn ? 96 : 0),
                }}
              >
                {stacked ? (
                  <div
                    className="sticky top-0 z-30 flex items-center justify-center gap-1 border-b border-e bg-muted/70 text-[12px] font-semibold text-muted-foreground backdrop-blur"
                    style={{ gridColumn: 1, gridRow: 1 }}
                  >
                    <IconCalendarEvent className="size-3.5 text-primary" />
                    {t("entry.day")}
                  </div>
                ) : null}
                <div
                  className="sticky top-0 z-30 flex items-center justify-center gap-1 border-b border-e bg-muted/70 text-[12px] font-semibold text-muted-foreground backdrop-blur"
                  style={{ gridColumn: timeCol, gridRow: 1 }}
                >
                  <IconClock className="size-3.5 text-primary" />
                  {t("time")}
                </div>
                {columns.map((column, index) => {
                  const count = visible.filter((entry) => columnOf(entry) === column.key).length;
                  return (
                    <div
                      key={column.key}
                      className="sticky top-0 z-20 flex min-w-0 flex-col items-center justify-center gap-0.5 border-b border-s bg-muted/70 px-2 text-center backdrop-blur"
                      style={{ gridColumn: index + firstCol, gridRow: 1 }}
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        {column.online ? (
                          <IconVideo className="size-4 shrink-0 text-primary" />
                        ) : (
                          <IconMapPin className="size-4 shrink-0 text-primary" />
                        )}
                        <b className="truncate text-[13px]">{column.label}</b>
                        {view !== "free" ? (
                          <span className="rounded-full bg-background px-1.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                            {new Intl.NumberFormat(locale === "en" ? "en-GB" : "ar-EG").format(count)}
                          </span>
                        ) : null}
                      </span>
                      {column.online ? (
                        <small className="text-[10.5px] text-muted-foreground">{t("unlimited")}</small>
                      ) : column.sub ? (
                        <small className="inline-flex items-center gap-1 text-[10.5px] text-muted-foreground tabular-nums">
                          <IconUsers className="size-3" />
                          {new Intl.NumberFormat(locale === "en" ? "en-GB" : "ar-EG").format(Number(column.sub))}
                        </small>
                      ) : null}
                    </div>
                  );
                })}
                {addColumn ? (
                  <button
                    type="button"
                    onClick={() => setDialog("room")}
                    className="sticky top-0 z-20 flex items-center justify-center gap-1 border-b border-s border-dashed bg-muted/40 text-[12.5px] font-semibold text-primary transition-colors hover:bg-primary/5"
                    style={{
                      gridColumn: columns.length + firstCol,
                      gridRow: 1,
                    }}
                  >
                    <IconPlus className="size-3.5" />
                    {t("addRoom").replace(/^\+\s*/, "")}
                  </button>
                ) : null}

                {stacked
                  ? blocks.map((weekday, b) => (
                      <div
                        key={`day-${weekday}`}
                        className={cn(
                          "border-e",
                          weekday === today ? "bg-primary text-primary-foreground" : "bg-muted/40",
                          b > 0 && separator,
                        )}
                        style={{
                          gridColumn: 1,
                          gridRow: `${b * R + 2} / span ${R}`,
                        }}
                      >
                        <span className="sticky top-[52px] flex flex-col items-center gap-0.5 px-2 pt-2.5 text-center">
                          <b className="text-[14px] leading-tight">{dayName(weekday!, locale)}</b>
                          <small
                            className={cn(
                              "text-[10.5px]",
                              weekday === today ? "text-primary-foreground/85" : "text-muted-foreground",
                            )}
                          >
                            {weekday === today
                              ? t("wall.today")
                              : t("wall.sessions", {
                                  count: visible.filter((entry) => entry.weekday === weekday).length,
                                })}
                          </small>
                        </span>
                      </div>
                    ))
                  : null}
                {blocks.flatMap((weekday, b) =>
                  rows.map((time, rowIndex) => {
                    const minute = minutesOf(time) % 60;
                    const hour = minute === 0;
                    const half = minute === 30;
                    return (
                      <div
                        key={`t-${weekday}-${time}`}
                        className={cn(
                          "relative border-e pe-3 tabular-nums",
                          b > 0 && rowIndex === 0 && separator,
                        )}
                        style={{
                          gridColumn: timeCol,
                          gridRow: b * R + rowIndex + 2,
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute end-0 top-0 h-px",
                            hour ? "w-2.5 bg-foreground/45" : half ? "w-1.5 bg-foreground/30" : "w-1 bg-foreground/20",
                          )}
                        />
                        <span
                          className={cn(
                            "block -translate-y-1/2 text-end leading-none",
                            hour
                              ? "text-[11px] font-semibold text-foreground/80"
                              : half
                                ? "text-[9.5px] text-muted-foreground"
                                : "text-[8.5px] text-muted-foreground/70",
                            rowIndex === 0 && "translate-y-0.5",
                          )}
                        >
                          {hour ? clock(time, locale) : tick(time, locale)}
                        </span>
                      </div>
                    );
                  }),
                )}

                {blocks.flatMap((block, b) =>
                  columns.flatMap((column, colIndex) =>
                    rows.map((time, rowIndex) => {
                      const slot = slotOf(column, block);
                      const key = `${slot.weekday}|${column.key}|${time}`;
                      const closed = breakRow(time);
                      const state =
                        hover?.key === key ? (hover.ok ? "ok" : "bad") : null;
                      return (
                        <div
                          key={key}
                          className={cn(
                            "border-e transition-colors",
                            b > 0 && rowIndex === 0 ? separator : line(time),
                            closed &&
                              "bg-[repeating-linear-gradient(-45deg,transparent_0_6px,color-mix(in_oklab,var(--color-muted-foreground)_14%,transparent)_6px_7px)]",
                            !closed &&
                              canManage &&
                              "cursor-pointer hover:bg-primary/5",
                            state === "ok" && "bg-emerald-500/15",
                            state === "bad" && "bg-destructive/15",
                          )}
                          style={{
                            gridColumn: colIndex + firstCol,
                            gridRow: b * R + rowIndex + 2,
                          }}
                          title={closed ? t("breakCell") : undefined}
                          onClick={() => {
                            if (closed || !canManage) return;
                            setDraft(newDraft(slot, time));
                          }}
                          onDragOver={(event) => {
                            if (!dragging) return;
                            const base = dragging.entry
                              ? shape(dragging.entry)
                              : null;
                            const probe: EntryShape = {
                              _id: base?._id ?? null,
                              weekday: slot.weekday,
                              start: time,
                              durationMin:
                                base?.durationMin ??
                                data.settings.defaultDurationMin,
                              room:
                                slot.room === undefined
                                  ? (base?.room ?? null)
                                  : slot.room,
                              instructor: base?.instructor ?? null,
                              group:
                                base?.group ?? dragging.demand?.group ?? null,
                              once: base?.once ?? null,
                            };
                            const ok =
                              blockingKinds(probe, others, data.settings)
                                .length === 0;
                            if (hover?.key !== key || hover.ok !== ok)
                              setHover({ key, ok });
                            if (ok) event.preventDefault();
                          }}
                          onDragLeave={() =>
                            setHover((current) =>
                              current?.key === key ? null : current,
                            )
                          }
                          onDrop={(event) => {
                            event.preventDefault();
                            drop(slot, time);
                          }}
                        />
                      );
                    }),
                  ),
                )}
                {addColumn
                  ? blocks.flatMap((weekday, b) =>
                      rows.map((time, rowIndex) => (
                        <div
                          key={`add-${weekday}-${time}`}
                          className={
                            b > 0 && rowIndex === 0 ? separator : line(time)
                          }
                          style={{
                            gridColumn: columns.length + firstCol,
                            gridRow: b * R + rowIndex + 2,
                          }}
                        />
                      )),
                    )
                  : null}

                {view === "free"
                  ? blocks.flatMap((weekday, b) =>
                      columns.flatMap((column, colIndex) =>
                        freeSegments(
                          others,
                          data.settings,
                          weekday!,
                          column.room!,
                        ).map((segment) => {
                          const length =
                            minutesOf(segment.end) - minutesOf(segment.start);
                          const offset =
                            (minutesOf(segment.start) -
                              minutesOf(data.settings.dayStart)) /
                            data.settings.step;
                          return (
                            <button
                              key={`free-${weekday}-${column.key}-${segment.start}`}
                              type="button"
                              disabled={!canManage}
                              onClick={() =>
                                setDraft(
                                  newDraft(
                                    slotOf(column, weekday),
                                    segment.start,
                                    {
                                      durationMin: Math.min(
                                        data.settings.defaultDurationMin,
                                        length - (length % data.settings.step),
                                      ),
                                    },
                                  ),
                                )
                              }
                              className="relative z-10 mx-1 my-0.5 grid content-center justify-items-center gap-0.5 rounded-[10px] border-2 border-dashed border-emerald-500/70 bg-emerald-500/8 px-2 text-center text-xs text-emerald-700 transition hover:bg-emerald-500/15 dark:text-emerald-400"
                              style={{
                                gridColumn: colIndex + firstCol,
                                gridRow: `${b * R + offset + 2} / span ${Math.max(1, Math.floor(length / data.settings.step))}`,
                              }}
                            >
                              {length < data.settings.step * 2 ? (
                                <span className="truncate text-[11.5px]">
                                  <b>{t("freeCard")}</b> ·{" "}
                                  <span className="tabular-nums">
                                    {clock(segment.start, locale)}
                                  </span>
                                </span>
                              ) : (
                                <>
                                  <b className="text-[13px]">{t("freeCard")}</b>
                                  <small className="tabular-nums">
                                    {clock(segment.start, locale)} –{" "}
                                    {clock(segment.end, locale)}
                                  </small>
                                  <small className="opacity-80">
                                    {durationLabel(length, locale)}
                                  </small>
                                </>
                              )}
                            </button>
                          );
                        }),
                      ),
                    )
                  : null}
                {visible.map((entry) => {
                  const col = columns.findIndex(
                    (column) => column.key === columnOf(entry),
                  );
                  const block = stacked ? days.indexOf(entry.weekday) : 0;
                  const offset = rows.indexOf(entry.start);
                  if (col < 0 || offset < 0 || block < 0) return null;
                  const row = block * R + offset;
                  const span = Math.max(
                    1,
                    Math.round(entry.durationMin / data.settings.step),
                  );
                  const color = entryColor(names, data.colorBy, entry);
                  const bad = problemIds.has(entry._id);
                  const details = [
                    entry.once
                      ? t("onceBadge", {
                          date: new Intl.DateTimeFormat(
                            locale === "en" ? "en-GB" : "ar-EG",
                            { day: "numeric", month: "short", timeZone: "UTC" },
                          ).format(new Date(`${entry.once}T00:00:00Z`)),
                        })
                      : null,
                    view !== "group" && entry.group
                      ? names.group.get(entry.group)
                      : null,
                    `${clock(entry.start, locale)}–${clock(endOf(entry), locale)}`,
                  ].filter(Boolean);
                  return (
                    <button
                      key={entry._id}
                      type="button"
                      draggable={canManage}
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", entry._id);
                        setDragging({ entry });
                      }}
                      onDragEnd={() => {
                        setDragging(null);
                        setHover(null);
                      }}
                      onClick={() =>
                        canManage && setDraft({ entry, id: entry._id })
                      }
                      className={cn(
                        "relative z-10 mx-1 my-0.5 overflow-hidden rounded-[10px] px-2 py-1.5 text-start text-xs leading-[1.45] transition",
                        canManage &&
                          "cursor-grab hover:shadow-md active:cursor-grabbing",
                        bad &&
                          "outline-2 -outline-offset-1 outline-destructive",
                        dragging?.entry?._id === entry._id && "opacity-40",
                      )}
                      style={{
                        gridColumn: col + firstCol,
                        gridRow: `${row + 2} / span ${span}`,
                        borderInlineStart: `4px solid ${color}`,
                        background: bad
                          ? "color-mix(in oklab, var(--color-destructive) 10%, var(--color-card))"
                          : `color-mix(in oklab, ${color} 13%, var(--color-card))`,
                      }}
                    >
                      {bad ? (
                        <span className="absolute end-1.5 top-1.5 grid size-[18px] place-items-center rounded-full bg-destructive text-[11px] font-bold text-white">
                          !
                        </span>
                      ) : null}
                      <b className="block truncate text-[12.5px]">
                        {courseName(entry)}
                      </b>
                      {view !== "instructor" && entry.instructor ? (
                        <span className="block truncate">
                          {names.instructor.get(entry.instructor)}
                        </span>
                      ) : null}
                      <small className="block truncate text-muted-foreground">
                        {details.join(" · ")}
                      </small>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-x-4.5 gap-y-2 border-t px-4 py-2.5 text-[12.5px] text-muted-foreground">
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
            <b className="font-medium">
              {data.colorBy === "COURSE"
                ? t("legend.colorCourse")
                : t("legend.color")}
              :
            </b>
            {[
              ...new Set(
                data.entries
                  .map((row) =>
                    data.colorBy === "COURSE" ? row.course : row.instructor,
                  )
                  .filter(Boolean) as string[],
              ),
            ].map((id) => (
              <span key={id} className="inline-flex items-center gap-1.5">
                <i
                  className="size-2.5 rounded-[3px]"
                  style={{
                    background: entryColor(
                      names,
                      data.colorBy,
                      data.colorBy === "COURSE"
                        ? { course: id, instructor: null }
                        : { course: null, instructor: id },
                    ),
                  }}
                />
                {(data.colorBy === "COURSE"
                  ? names.course.get(id)
                  : names.instructor.get(id)) ?? "—"}
              </span>
            ))}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="size-2.5 rounded-[3px] bg-[repeating-linear-gradient(-45deg,#999_0_2px,transparent_2px_4px)]" />
            {t("legend.closed")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="size-2.5 rounded-[3px] bg-destructive" />
            {t("legend.conflict")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="size-2.5 rounded-[3px] bg-emerald-500" />
            {t("legend.drop")}
          </span>
        </div>
      </div>

      {full ? (
        <BoardWall
          board={data}
          entries={view === "free" ? data.entries : visible}
          rooms={
            view === "room"
              ? roomList.filter((room) => room._id === selected)
              : (roomList)
          }
          names={names}
          title={t("wall.title", { name: currentLabel })}
          term={term}
          onOpen={canManage ? (entry) => setDraft({ entry, id: entry._id }) : null}
          onAdd={
            canManage
              ? (weekday, room, start) => setDraft(newDraft({ weekday, room, online: false }, start))
              : null
          }
          showFree={view === "week" || view === "room" || view === "free"}
          onClose={() => setFull(false)}
        />
      ) : null}

      {draft ? (
        <EntryDialog
          board={data}
          draft={draft}
          rooms={roomList}
          onClose={() => setDraft(null)}
          onSaved={(warnings) => {
            setDraft(null);
            setNotice(
              warnings.length
                ? { tone: "bad", text: warnings.join(" ") }
                : null,
            );
          }}
          onStale={() => {
            void actions.reload();
            setDraft(null);
            setNotice({ tone: "bad", text: t("stale") });
          }}
        />
      ) : null}
      {dialog === "settings" ? (
        <BoardSettingsDialog
          board={data}
          rooms={roomList}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === "term" ? (
        <NewTermDialog
          copyFrom={data.entries.length ? data._id : null}
          onClose={() => setDialog(null)}
          onCreated={(created) => {
            setDialog(null);
            setBoardId(created._id);
            setNotice({ tone: "ok", text: tt("created", { name: termLabel(created) }) });
          }}
        />
      ) : null}
      {dialog === "room" ? (
        <NewRoomDialog rooms={roomList} onClose={() => setDialog(null)} />
      ) : null}
    </div>
  );
}

function Pending({
  board,
  names,
  canManage,
  onDrag,
  onError,
}: {
  board: ScheduleBoard;
  names: Names;
  canManage: boolean;
  onDrag: (demand: BoardDemand | null) => void;
  onError: (error: unknown) => void;
}) {
  const t = useTranslations("schedule.board");
  const courses = usePlatformCourses({ limit: 100 });
  const groups = useStudentGroups();
  const actions = useScheduleBoardActions(board);
  const [adding, setAdding] = useState(false);
  const [course, setCourse] = useState("");
  const [group, setGroup] = useState("");
  const [sessions, setSessions] = useState(2);

  const save = (demand: BoardDemand[]) =>
    actions.saveSettings.mutate({ demand }, { onError });
  const locale = useLocale();
  const number = (value: number) =>
    new Intl.NumberFormat(locale === "en" ? "en-GB" : "ar-EG").format(value);
  const primaryOf = (courseId: string) =>
    (courses.data?.data ?? []).find((row) => row._id === courseId)
      ?.instructors?.[0] ?? null;

  return (
    <>
      <h4 className="text-[13px] font-medium text-muted-foreground">
        {t("pending")}
      </h4>
      {board.demand.length ? (
        board.demand.map((row) => {
          const done = board.entries.filter(
            (entry) =>
              entry.course === row.course &&
              (entry.group ?? null) === (row.group ?? null),
          ).length;
          const teacher = primaryOf(row.course);
          const color = entryColor(names, board.colorBy, {
            course: row.course,
            instructor: teacher,
          });
          return (
            <div
              key={`${row.course}-${row.group}`}
              draggable={canManage}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "copy";
                event.dataTransfer.setData("text/plain", row.course);
                onDrag(row);
              }}
              onDragEnd={() => onDrag(null)}
              className={cn(
                "group relative grid gap-0.5 rounded-xl border border-dashed bg-card px-2.5 py-2 text-[13px]",
                canManage && "cursor-grab",
              )}
              style={{ borderInlineStart: `4px solid ${color}` }}
            >
              <b className="truncate pe-5">
                {names.course.get(row.course) ?? "—"}
                {row.group ? ` — ${names.group.get(row.group) ?? ""}` : ""}
              </b>
              <small className="text-muted-foreground">
                {teacher ? `${names.instructor.get(teacher) ?? ""} · ` : ""}
                {t("progress", {
                  done: number(Math.min(done, row.sessions)),
                  total: number(row.sessions),
                })}
                {done >= row.sessions ? " ✓" : ""}
              </small>
              <span className="mt-1 h-[5px] overflow-hidden rounded-full bg-border">
                <i
                  className="block h-full"
                  style={{
                    width: `${Math.max(4, Math.min(100, (done / row.sessions) * 100))}%`,
                    background: color,
                  }}
                />
              </span>
              {canManage ? (
                <button
                  type="button"
                  aria-label={t("removeDemand")}
                  onClick={() =>
                    save(board.demand.filter((item) => item !== row))
                  }
                  className="absolute end-1.5 top-1.5 hidden rounded p-0.5 text-muted-foreground hover:text-destructive group-hover:block"
                >
                  <IconX className="size-3.5" />
                </button>
              ) : null}
            </div>
          );
        })
      ) : (
        <p className="text-[12.5px] text-muted-foreground">
          {t("pendingEmpty")}
        </p>
      )}
      {canManage ? (
        adding ? (
          <div className="grid gap-1.5 rounded-xl border bg-card p-2.5">
            <NativeSelect
              value={course}
              onChange={(event) => setCourse(event.target.value)}
              className="h-8 text-[13px]"
              aria-label={t("entry.course")}
            >
              <option value="">{t("entry.course")}</option>
              {(courses.data?.data ?? []).map((row) => (
                <option key={row._id} value={row._id}>
                  {row.title}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              value={group}
              onChange={(event) => setGroup(event.target.value)}
              className="h-8 text-[13px]"
              aria-label={t("entry.group")}
            >
              <option value="">{t("entry.allGroups")}</option>
              {(groups.data ?? []).map((row) => (
                <option key={row._id} value={row._id}>
                  {row.name}
                </option>
              ))}
            </NativeSelect>
            <label className="flex items-center gap-2 text-[12.5px]">
              <Input
                type="number"
                min={1}
                max={14}
                value={sessions}
                onChange={(event) =>
                  setSessions(Number(event.target.value) || 1)
                }
                className="h-8 w-16"
              />
              {t("perWeek")}
            </label>
            <Button
              size="sm"
              disabled={!course || actions.saveSettings.isPending}
              onClick={() => {
                save([
                  ...board.demand,
                  { course, group: group || null, sessions },
                ]);
                setAdding(false);
                setCourse("");
                setGroup("");
              }}
            >
              {t("demandAdd")}
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="justify-self-start text-[12.5px] font-medium text-primary hover:underline"
          >
            + {t("addDemand")}
          </button>
        )
      ) : null}
    </>
  );
}
