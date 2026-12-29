"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "cn";
import { IconArrowsMinimize, IconCalendarEvent, IconClock, IconMapPin, IconVideo } from "@easy-edu/icons";

import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { usePlatform } from "@/components/providers/components/platform.provider";

import type { BoardEntry, ScheduleBoard } from "../../../_hooks/use-schedule-board";
import { clock, dayName, distinctColor, entryColor, freeSegments, minutesOf, orderedDays, timeOf } from "./board-math";

type Names = {
  course: Map<string, string>;
  instructor: Map<string, string>;
  group: Map<string, string>;
  room: Map<string, string>;
};

export function BoardWall({
  board,
  entries,
  rooms,
  names,
  title,
  term,
  onOpen,
  onAdd,
  onClose,
  inline = false,
  freeOnly = false,
  showFree = true,
}: {
  board: ScheduleBoard;
  entries: BoardEntry[];
  rooms: { _id: string; name: string }[];
  names: Names;
  title: string;
  term: string | null;
  onOpen: ((entry: BoardEntry) => void) | null;
  onAdd: ((weekday: number, room: string, start: string) => void) | null;
  onClose: () => void;
  inline?: boolean;
  freeOnly?: boolean;
  showFree?: boolean;
}) {
  const t = useTranslations("schedule.board.wall");
  const locale = useLocale();
  const { platform } = usePlatform();
  const fmt = locale === "en" ? "en-GB" : "ar-EG";

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const today = now.getDay();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const [mark, setMark] = useState("");
  const days = orderedDays(board.settings.workDays);
  const endOf = (entry: BoardEntry) => timeOf(minutesOf(entry.start) + entry.durationMin);
  const weekly = useMemo(
    () => entries.filter((entry) => !entry.once && days.includes(entry.weekday)),
    [entries, days],
  );
  const hasOnline = weekly.some((entry) => entry.mode === "ONLINE") || !rooms.length;
  const columns = [
    ...rooms.map((room) => ({ key: room._id, label: room.name, online: false })),
    ...(hasOnline ? [{ key: "online", label: t("online"), online: true }] : []),
  ];
  const colOf = (entry: BoardEntry) => (entry.mode === "ONLINE" ? "online" : (entry.room ?? "online"));
  const occupied = board.entries.filter((entry) => !entry.once);
  const freeOf = (day: number, column: { key: string; online: boolean }) =>
    column.online || !showFree ? [] : freeSegments(occupied, board.settings, day, column.key);
  const short = (value: string) => new Intl.DateTimeFormat(fmt, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(
    new Date(Date.UTC(2000, 0, 1, Number(value.slice(0, 2)), Number(value.slice(3, 5)))),
  );

  const planOf = (day: number) => {
    type Item = { key: string; start: number; end: number; entry: BoardEntry | null; free: { start: string; end: string } | null };
    const byColumn = columns.map((column) => {
      const items: Item[] = [
        ...(freeOnly ? [] : weekly)
          .filter((entry) => entry.weekday === day && colOf(entry) === column.key)
          .map((entry) => ({
            key: entry._id,
            start: minutesOf(entry.start),
            end: minutesOf(entry.start) + entry.durationMin,
            entry,
            free: null,
          })),
        ...freeOf(day, column).map((free) => ({
          key: `free-${free.start}`,
          start: minutesOf(free.start),
          end: minutesOf(free.end),
          entry: null,
          free,
        })),
      ].sort((a, b) => a.start - b.start || a.end - b.end);
      const clusters: { start: number; end: number; items: Item[] }[] = [];
      for (const item of items) {
        const last = clusters[clusters.length - 1];
        if (last && item.start < last.end) {
          last.items.push(item);
          last.end = Math.max(last.end, item.end);
        } else clusters.push({ start: item.start, end: item.end, items: [item] });
      }
      return { column, clusters };
    });
    const points = [...new Set(byColumn.flatMap((row) => row.clusters.flatMap((c) => [c.start, c.end])))].sort((a, b) => a - b);
    const bands = points
      .slice(0, -1)
      .map((start, index) => ({ start, end: points[index + 1] }))
      .filter((band) => byColumn.some((row) => row.clusters.some((c) => c.start <= band.start && c.end >= band.end)));
    const bandAt = (minute: number) => bands.findIndex((band) => band.start === minute);
    const bandEnding = (minute: number) => bands.findIndex((band) => band.end === minute);
    return { bands, byColumn, bandAt, bandEnding };
  };
  const plans = days.map((day) => ({ day, ...planOf(day) }));
  let cursor = 2;
  const placed = plans.map((plan) => {
    const rows = Math.max(plan.bands.length, 1);
    const first = cursor;
    cursor += rows;
    return { ...plan, first, rows };
  });

  const teachers = [...new Set(weekly.map((entry) => entry.instructor).filter(Boolean) as string[])];
  const groups = [...new Set(weekly.map((entry) => entry.group).filter(Boolean) as string[])];
  const matches = (entry: BoardEntry) =>
    !mark || (mark.startsWith("i:") ? entry.instructor === mark.slice(2) : entry.group === mark.slice(2));

  const grid = (
      <div className={inline ? "max-h-[78vh] overflow-auto p-2" : "min-h-0 flex-1 overflow-auto p-3"}>
        <div
          className="grid min-h-full overflow-hidden rounded-2xl border bg-card"
          style={{
            gridTemplateColumns: `5.5rem 7.5rem repeat(${columns.length}, minmax(9rem, 1fr))`,
            gridTemplateRows: `auto repeat(${cursor - 2}, minmax(2.1rem, 1fr))`,
            minWidth: `calc(13rem + ${columns.length} * 9rem)`,
          }}
        >
          <div
            className="sticky top-0 z-20 flex items-center justify-center gap-1 border-b bg-muted/70 text-[12px] font-semibold text-muted-foreground"
            style={{ gridColumn: 1, gridRow: 1 }}
          >
            <IconCalendarEvent className="size-3.5" />
            {t("day")}
          </div>
          <div
            className="sticky top-0 z-20 flex items-center justify-center gap-1 border-s border-b bg-muted/70 text-[12px] font-semibold text-muted-foreground"
            style={{ gridColumn: 2, gridRow: 1 }}
          >
            <IconClock className="size-3.5" />
            {t("time")}
          </div>
          {columns.map((column, c) => {
            const count = weekly.filter((entry) => colOf(entry) === column.key).length;
            return (
              <div
                key={column.key}
                className="sticky top-0 z-20 flex items-center justify-center gap-1.5 border-s border-b bg-muted/70 px-2 py-2 text-[13px] font-semibold"
                style={{ gridColumn: c + 3, gridRow: 1 }}
              >
                {column.online ? <IconVideo className="size-4 text-primary" /> : <IconMapPin className="size-4 text-primary" />}
                <span className="truncate">{column.label}</span>
                <span className="rounded-full bg-background px-2 text-xs font-medium text-muted-foreground tabular-nums">
                  {new Intl.NumberFormat(fmt).format(count)}
                </span>
              </div>
            );
          })}

          {placed.map(({ day, bands, byColumn, bandAt, bandEnding, first, rows }, dayIndex) => {
            const isToday = day === today;
            const sessions = weekly.filter((entry) => entry.weekday === day).length;
            const edge = dayIndex > 0 ? "border-t-2 border-t-foreground/15" : "";
            return (
              <div key={day} className="contents">
                <div
                  className={cn(
                    "flex flex-col justify-center gap-0.5 px-2.5 py-1.5",
                    edge,
                    isToday ? "bg-primary text-primary-foreground" : "bg-muted/30",
                  )}
                  style={{ gridColumn: 1, gridRow: `${first} / span ${rows}` }}
                >
                  <span className="text-[15px] font-bold leading-tight">{dayName(day, locale)}</span>
                  <span className={cn("text-[11px]", isToday ? "text-primary-foreground/85" : "text-muted-foreground")}>
                    {isToday ? t("today") : t("sessions", { count: sessions })}
                  </span>
                </div>

                {bands.length === 0 ? (
                  <div
                    className={cn("flex items-center border-s px-3 text-xs text-muted-foreground", edge)}
                    style={{ gridColumn: `2 / span ${columns.length + 1}`, gridRow: first }}
                  >
                    {t("sessions", { count: 0 })}
                  </div>
                ) : null}

                {bands.map((band, b) => {
                  const live = isToday && nowMin >= band.start && nowMin < band.end;
                  return (
                    <div key={`band-${band.start}`} className="contents">
                      <div
                        className={cn(
                          "flex items-center justify-center border-s px-1 text-[11.5px] font-semibold tabular-nums",
                          b > 0 ? "border-t border-t-border/60" : edge,
                          live ? "bg-primary/12 text-primary" : "bg-muted/20 text-muted-foreground",
                        )}
                        style={{ gridColumn: 2, gridRow: first + b }}
                      >
                        {short(timeOf(band.start))} – {short(timeOf(band.end))}
                      </div>
                      {columns.map((column, c) => (
                        <div
                          key={column.key}
                          className={cn("border-s", b > 0 ? "border-t border-t-border/40" : edge, isToday && "bg-primary/[0.03]")}
                          style={{ gridColumn: c + 3, gridRow: first + b }}
                        />
                      ))}
                    </div>
                  );
                })}

                {byColumn.flatMap(({ column, clusters }, c) =>
                  clusters.map((cluster) => {
                    const from = bandAt(cluster.start);
                    const to = bandEnding(cluster.end);
                    if (from < 0 || to < 0) return null;
                    const span = to - from + 1;
                    return (
                      <div
                        key={`${column.key}-${cluster.start}`}
                        className="relative z-[1] flex min-w-0 flex-col gap-0.5 p-[3px]"
                        style={{ gridColumn: c + 3, gridRow: `${first + from} / span ${span}` }}
                      >
                        {cluster.items.map((item) => {
                          const range = `${short(timeOf(item.start))} – ${short(timeOf(item.end))}`;
                          const showRange = span > 1 || cluster.items.length > 1;
                          if (item.free) {
                            return (
                              <button
                                key={item.key}
                                type="button"
                                disabled={!onAdd}
                                onClick={() => onAdd?.(day, column.key, item.free!.start)}
                                title={`${t("freeHint")}\n${range}`}
                                className={cn(
                                  "flex w-full flex-1 items-center justify-center gap-1.5 rounded-md border border-dashed border-success/45 bg-success/[0.06] px-1.5 text-[11px] leading-tight text-success transition-colors",
                                  onAdd && "hover:bg-success/12",
                                  mark && "opacity-40",
                                )}
                              >
                                <b className="font-semibold">{t("free")}</b>
                                {showRange ? <span className="tabular-nums opacity-80">{range}</span> : null}
                              </button>
                            );
                          }
                          const entry = item.entry!;
                          const color = entryColor(names, board.colorBy, entry);
                          const tone = `color-mix(in oklab, ${color} 80%, var(--foreground))`;
                          const live = isToday && nowMin >= item.start && nowMin < item.end;
                          const past = isToday && nowMin >= item.end;
                          const course = (entry.course && names.course.get(entry.course)) || entry.title || "—";
                          const people = [
                            entry.instructor ? names.instructor.get(entry.instructor) : null,
                            entry.group ? names.group.get(entry.group) : null,
                          ].filter(Boolean) as string[];
                          return (
                            <button
                              key={item.key}
                              type="button"
                              disabled={!onOpen}
                              onClick={() => onOpen?.(entry)}
                              title={[range, course, ...people].join("\n")}
                              className={cn(
                                "flex w-full flex-1 flex-col justify-center rounded-md border-s-[3px] px-1.5 py-0.5 text-start leading-tight transition-all",
                                onOpen && "hover:shadow-sm hover:brightness-[0.97]",
                                live && "ring-2 ring-primary",
                                !matches(entry) ? "opacity-20" : past && "opacity-50",
                              )}
                              style={{ borderInlineStartColor: color, background: `color-mix(in oklab, ${color} 12%, var(--card))` }}
                            >
                              <span className="flex min-w-0 items-center gap-1.5">
                                {live ? (
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                                    <span className="size-1 animate-pulse rounded-full bg-primary-foreground" />
                                    {t("now")}
                                  </span>
                                ) : null}
                                {showRange ? (
                                  <b className="shrink-0 text-[11px] tabular-nums" style={{ color: tone }}>
                                    {range}
                                  </b>
                                ) : null}
                                <span className="truncate text-[12.5px] font-semibold">{course}</span>
                              </span>
                              {people.length ? (
                                <span className="block truncate text-[11px] text-muted-foreground">
                                  {people.join(locale === "en" ? " · " : "، ")}
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    );
                  }),
                )}
              </div>
            );
          })}
        </div>
      </div>
  );
  if (inline) return grid;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background" role="dialog" aria-modal="true" aria-label={title}>
      <header className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b bg-card px-4 py-2">
        <div className="flex min-w-0 items-center gap-3">
          {platform.logo?.fileUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={platform.logo.fileUrl} alt="" className="size-8 rounded-lg border bg-white object-contain p-0.5" />
          ) : null}
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">{platform.name}</p>
            <h2 className="truncate text-base font-bold tracking-tight">{title}</h2>
          </div>
          {term ? <span className="hidden rounded-full border px-3 py-1 text-xs text-muted-foreground md:inline">{term}</span> : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Stat>{t("sessions", { count: weekly.length })}</Stat>
          <Stat>{t("teachers", { count: teachers.length })}</Stat>
          <Stat>{t("rooms", { count: rooms.length })}</Stat>
        </div>

        <span className="flex-1" />

        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary tabular-nums">
          <IconClock className="size-4" />
          {dayName(today, locale)}، {new Intl.DateTimeFormat(fmt, { hour: "numeric", minute: "2-digit" }).format(now)}
        </span>

        <NativeSelect
          value={mark}
          onChange={(event) => setMark(event.target.value)}
          className="h-9 w-auto min-w-44 rounded-full text-sm"
          aria-label={t("highlight")}
        >
          <option value="">{t("highlightAll")}</option>
          {teachers.length ? (
            <optgroup label={t("teachersGroup")}>
              {teachers.map((id) => (
                <option key={id} value={`i:${id}`}>
                  {names.instructor.get(id) ?? "—"}
                </option>
              ))}
            </optgroup>
          ) : null}
          {groups.length ? (
            <optgroup label={t("groupsGroup")}>
              {groups.map((id) => (
                <option key={id} value={`g:${id}`}>
                  {names.group.get(id) ?? "—"}
                </option>
              ))}
            </optgroup>
          ) : null}
        </NativeSelect>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <IconArrowsMinimize className="size-4" />
          {t("exit")}
        </button>
      </header>

      {grid}

      {teachers.length ? (
        <footer className="flex flex-wrap items-center gap-2 border-t bg-card px-4 py-1.5 text-sm">
          <span className="text-xs font-semibold text-muted-foreground">{t("legend")}</span>
          {teachers.map((id) => {
            const on = mark === `i:${id}`;
            const color =
              board.colorBy === "COURSE" ? "var(--muted-foreground)" : distinctColor(id, [...names.instructor.keys()]);
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMark(on ? "" : `i:${id}`)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
                  on ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/40 hover:bg-muted",
                )}
              >
                <span className="size-2.5 rounded-full" style={{ background: color }} />
                {names.instructor.get(id) ?? "—"}
              </button>
            );
          })}
        </footer>
      ) : null}
    </div>
  );
}

function Stat({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{children}</span>;
}
