"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { IconCalendarTime, IconChevronLeft, IconMapPin, IconPlus, IconTrash, IconUsers } from "@easy-edu/icons";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { FieldError } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { cn } from "@academyos/frontend-shared/lib/utils";
import { platformHref } from "@/lib/utils/platform-path";

import { type BoardSettings, type ScheduleBoard, useScheduleBoard } from "../../_hooks/use-schedule-board";
import { ROOM_LIMITS, type Room, useRooms, useSaveRooms } from "../../_hooks/use-schedule-templates";

type Row = { key: string; id: string | null; name: string; capacity: string };

const toRows = (rooms: Room[]): Row[] => rooms.map((room) => ({ key: room._id, id: room._id, name: room.name, capacity: room.capacity ? String(room.capacity) : "" }));
const sameRows = (a: Row[], b: Row[]) =>
  a.length === b.length && a.every((row, at) => row.id === b[at].id && row.name.trim() === b[at].name.trim() && row.capacity === b[at].capacity);

const minutesOf = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
};

const dayMinutes = (settings: BoardSettings) =>
  Math.max(
    0,
    minutesOf(settings.dayEnd) -
      minutesOf(settings.dayStart) -
      settings.breaks.reduce((sum, item) => sum + Math.max(0, minutesOf(item.end) - minutesOf(item.start)), 0),
  );

const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

type Usage = { sessions: number; minutes: number; byDay: Map<number, number> };

function roomUsage(board: ScheduleBoard | undefined) {
  const usage = new Map<string, Usage>();
  for (const entry of board?.entries ?? []) {
    if (!entry.room || entry.once) continue;
    const current = usage.get(entry.room) ?? { sessions: 0, minutes: 0, byDay: new Map() };
    current.sessions += 1;
    current.minutes += entry.durationMin;
    current.byDay.set(entry.weekday, (current.byDay.get(entry.weekday) ?? 0) + entry.durationMin);
    usage.set(entry.room, current);
  }
  return usage;
}

export function RoomsView() {
  const t = useTranslations("rooms");
  const locale = useLocale();
  const { can, subdomain } = usePlatform();
  const editable = can("PLATFORM_SETTINGS_WRITE");
  const canSchedule = can("PLATFORM_SCHEDULE_READ");
  const rooms = useRooms();
  const board = useScheduleBoard(null, canSchedule);
  const save = useSaveRooms();
  const initial = useMemo(() => toRows(rooms.data ?? []), [rooms.data]);
  const [edited, setEdited] = useState<Row[] | null>(null);
  const rows = edited ?? initial;
  const setRows = (change: (list: Row[]) => Row[]) => setEdited((current) => change(current ?? initial));

  const usage = useMemo(() => roomUsage(board.data), [board.data]);
  const settings = board.data?.settings;
  const workDays = settings ? WEEK_ORDER.filter((day) => settings.workDays.includes(day)) : [];
  const perDay = settings ? dayMinutes(settings) : 0;
  const weekMinutes = perDay * workDays.length;
  const termName = board.data ? board.data.name || null : undefined;
  const inTerm = termName === undefined ? null : termName ? t("inTerm", { term: termName }) : t("inCurrentTerm");

  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const dayName = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
  const nameOf = (day: number) => dayName.format(new Date(Date.UTC(1970, 0, 4 + day)));

  const dirty = !sameRows(rows, initial);
  const names = rows.map((row) => row.name.trim().toLowerCase()).filter(Boolean);
  const duplicate = names.length !== new Set(names).size;
  const update = (key: string, patch: Partial<Row>) => setRows((list) => list.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const move = (index: number, by: number) =>
    setRows((list) => {
      const next = [...list];
      const [row] = next.splice(index, 1);
      next.splice(index + by, 0, row);
      return next;
    });
  const add = () => setRows((list) => [...list, { key: `new-${Date.now()}`, id: null, name: "", capacity: "" }]);

  const submit = () =>
    save.mutate(
      rows
        .filter((row) => row.name.trim())
        .map((row) => ({ id: row.id, name: row.name.trim(), capacity: Number(row.capacity) > 0 ? Math.floor(Number(row.capacity)) : null })),
      { onSuccess: () => setEdited(null) },
    );

  const saved = rooms.data ?? [];
  const savedSeats = saved.reduce((sum, room) => sum + (room.capacity ?? 0), 0);
  const bookedMinutes = saved.reduce((sum, room) => sum + (usage.get(room._id)?.minutes ?? 0), 0);
  const totalCapacity = weekMinutes * saved.length;
  const full = rows.length >= ROOM_LIMITS.perPlatform;

  return (
    <div className="space-y-5 pb-4">
      <section className="relative overflow-hidden rounded-2xl border bg-card">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-linear-to-l from-primary/[0.08] via-transparent to-transparent ltr:bg-linear-to-r" />
        <div className="relative flex flex-wrap items-end justify-between gap-5 p-5 md:p-6">
          <div className="min-w-0 basis-80 space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{t("title")}</h1>
            <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canSchedule ? (
              <Button variant="outline" size="sm" nativeButton={false} render={<Link href={platformHref(subdomain, "/courses/schedule")} />}>
                <IconCalendarTime data-icon="inline-start" />
                {t("openBoard")}
              </Button>
            ) : null}
            {editable ? (
              <Button type="button" size="sm" disabled={full} onClick={add}>
                <IconPlus data-icon="inline-start" />
                {t("add")}
              </Button>
            ) : null}
          </div>
        </div>
        {saved.length ? (
          <dl className="relative grid grid-cols-1 border-t bg-background/60 sm:grid-cols-3 [&>*+*]:border-t sm:[&>*+*]:border-s sm:[&>*+*]:border-t-0">
            <Stat label={t("statRooms")} value={number.format(saved.length)} />
            <Stat label={t("statSeats")} value={savedSeats ? number.format(savedSeats) : "—"} note={savedSeats ? undefined : t("statSeatsNone")} />
            <Stat
              label={t("statUse")}
              value={totalCapacity ? percent.format(bookedMinutes / totalCapacity) : "—"}
              note={inTerm ? t("statUseNote", { where: inTerm, hours: number.format(bookedMinutes / 60) }) : t("noTerm")}
            />
          </dl>
        ) : null}
      </section>

      {rooms.isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-56 rounded-2xl" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
          <IconMapPin className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
          {editable ? (
            <Button type="button" size="sm" onClick={add}>
              <IconPlus data-icon="inline-start" />
              {t("addFirst")}
            </Button>
          ) : null}
        </div>
      ) : (
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((row, index) => {
            const use = row.id ? usage.get(row.id) : undefined;
            const ratio = use && weekMinutes ? Math.min(1, use.minutes / weekMinutes) : 0;
            const seats = Number(row.capacity) > 0 ? Math.floor(Number(row.capacity)) : null;
            return (
              <li
                key={row.key}
                className={cn(
                  "group relative flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/30",
                  !row.id && "border-primary/40 bg-primary/[0.03]",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <span className="tabular-nums">{t("column", { n: number.format(index + 1) })}</span>
                    {!row.id ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] text-primary">{t("new")}</span> : null}
                  </span>
                  {editable ? (
                    <div className="flex items-center gap-0.5 opacity-70 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={t("moveEarlier")}
                        title={t("moveEarlier")}
                        disabled={index === 0}
                        onClick={() => move(index, -1)}
                      >
                        <IconChevronLeft className="rotate-180 rtl:rotate-0" />
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={t("moveLater")}
                        title={t("moveLater")}
                        disabled={index === rows.length - 1}
                        onClick={() => move(index, 1)}
                      >
                        <IconChevronLeft className="rtl:rotate-180" />
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={t("remove")}
                        title={t("remove")}
                        onClick={() => setRows((list) => list.filter((item) => item.key !== row.key))}
                      >
                        <IconTrash />
                      </Button>
                    </div>
                  ) : null}
                </div>

                <div className="space-y-2">
                  {editable ? (
                    <Input
                      aria-label={t("name")}
                      value={row.name}
                      maxLength={ROOM_LIMITS.name}
                      placeholder={t("namePlaceholder")}
                      autoFocus={!row.id && !row.name}
                      onChange={(event) => update(row.key, { name: event.target.value })}
                      className="-mx-2 h-10 w-[calc(100%+1rem)] border-transparent bg-transparent px-2 text-lg font-semibold shadow-none hover:border-border focus-visible:border-ring dark:bg-transparent"
                    />
                  ) : (
                    <h2 className="truncate text-lg font-semibold">{row.name}</h2>
                  )}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <IconUsers className="size-4 text-icon" aria-hidden="true" />
                    {editable ? (
                      <label className="flex items-center gap-2">
                        <span className="sr-only">{t("capacity")}</span>
                        <Input
                          type="number"
                          dir="ltr"
                          min={1}
                          value={row.capacity}
                          placeholder="—"
                          onChange={(event) => update(row.key, { capacity: event.target.value })}
                          className="h-8 w-20 text-center tabular-nums"
                        />
                        <span>{t("seatsUnit")}</span>
                      </label>
                    ) : (
                      <span>{seats ? t("seats", { count: seats }) : t("noCapacity")}</span>
                    )}
                  </div>
                </div>

                <div className="mt-auto space-y-2.5 rounded-xl bg-muted/40 p-3">
                  {!row.id ? (
                    <p className="text-xs text-muted-foreground">{t("unsavedRoom")}</p>
                  ) : !inTerm ? (
                    <p className="text-xs text-muted-foreground">{t("noTerm")}</p>
                  ) : !use ? (
                    <p className="text-xs text-muted-foreground">{t("idle", { where: inTerm })}</p>
                  ) : (
                    <>
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-foreground">{t("usage", { sessions: use.sessions, hours: number.format(use.minutes / 60) })}</span>
                        {weekMinutes ? <span className="tabular-nums text-muted-foreground">{t("occupancy", { value: percent.format(ratio) })}</span> : null}
                      </div>
                      {weekMinutes ? (
                        <div className="h-1.5 overflow-hidden rounded-full bg-background">
                          <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${Math.max(2, ratio * 100)}%` }} />
                        </div>
                      ) : null}
                      {workDays.length && perDay ? (
                        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${workDays.length}, minmax(0, 1fr))` }}>
                          {workDays.map((day) => {
                            const minutes = use.byDay.get(day) ?? 0;
                            const label = t("dayHours", { day: nameOf(day), hours: number.format(minutes / 60) });
                            const level = minutes ? 0.12 + 0.5 * Math.min(1, minutes / perDay) : 0;
                            return (
                              <div
                                key={day}
                                title={label}
                                aria-label={label}
                                className="flex min-w-0 flex-col items-center gap-0.5 rounded-lg px-0.5 py-1.5"
                                style={{ backgroundColor: minutes ? `color-mix(in oklab, var(--primary) ${Math.round(level * 100)}%, transparent)` : "var(--background)" }}
                              >
                                <span className={cn("text-xs font-semibold tabular-nums", minutes ? "text-foreground" : "text-muted-foreground/60")}>
                                  {minutes ? number.format(minutes / 60) : "—"}
                                </span>
                                <span className="max-w-full truncate text-[10px] text-muted-foreground">{nameOf(day)}</span>
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              </li>
            );
          })}

          {editable && !full ? (
            <li>
              <button
                type="button"
                onClick={add}
                className="flex h-full min-h-40 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/[0.03] hover:text-primary"
              >
                <IconPlus className="size-5" aria-hidden="true" />
                {t("add")}
              </button>
            </li>
          ) : null}
        </ol>
      )}

      <p className="text-xs text-muted-foreground">{t("note")}</p>

      {editable && (dirty || save.error) ? (
        <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card/95 px-4 py-3 shadow-lg backdrop-blur">
          <div className="min-w-0 text-sm">
            {duplicate ? (
              <FieldError>{t("duplicate")}</FieldError>
            ) : save.error ? (
              <FieldError>{save.error.message}</FieldError>
            ) : (
              <span className="text-muted-foreground">{t("unsaved")}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" variant="ghost" disabled={save.isPending} onClick={() => setEdited(null)}>
              {t("discard")}
            </Button>
            <Button type="button" size="sm" disabled={save.isPending || duplicate || !dirty} onClick={submit}>
              {save.isPending ? <Spinner data-icon="inline-start" /> : null}
              {t("save")}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="px-5 py-3 md:px-6">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-xl font-semibold tabular-nums">{value}</dd>
      {note ? <p className="mt-0.5 truncate text-xs text-muted-foreground">{note}</p> : null}
    </div>
  );
}
