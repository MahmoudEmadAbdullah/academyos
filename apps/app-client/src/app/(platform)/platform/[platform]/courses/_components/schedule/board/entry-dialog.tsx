"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "cn";
import {
  IconAlertTriangle,
  IconBook2,
  IconCalendarEvent,
  IconCircleCheck,
  IconClock,
  IconMapPin,
  IconPlus,
  IconRepeat,
  IconTrash,
  IconVideo,
  IconX,
} from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { ApiError } from "@/lib/apis/graphql-client";

import { useStudentGroups } from "../../../../students/_hooks/use-access";
import { useInstructors } from "../../../_hooks/use-instructors";
import { usePlatformCourses } from "../../../_hooks/use-platform-courses";
import {
  type BoardEntry,
  type BoardEntryInput,
  type BoardIssue,
  type BoardSuggestion,
  type ScheduleBoard,
  useCheckEntry,
  useScheduleBoardActions,
} from "../../../_hooks/use-schedule-board";
import { CoursePicker } from "./course-picker";
import { blockingKinds, clock, dayName, durationLabel, minutesOf, orderedDays, rowsOf, timeOf } from "./board-math";

export type EntryDraft = { id?: string; entry: Partial<BoardEntry> };

export function useIssueText() {
  const t = useTranslations("schedule.board.issue");
  const locale = useLocale();
  return (issue: BoardIssue) => {
    const time =
      issue.otherStart && issue.otherDurationMin
        ? `${issue.otherWeekday !== null ? `${dayName(issue.otherWeekday, locale)} ` : ""}${clock(issue.otherStart, locale)}–${clock(
            timeOf(minutesOf(issue.otherStart) + issue.otherDurationMin),
            locale,
          )}`
        : "";
    return t(issue.kind, { other: issue.otherTitle ?? "", time });
  };
}

type Slot = { key: string; weekday: number; date: string; start: string; duration: number };
type CheckResult = { issues: BoardIssue[]; suggestions: BoardSuggestion[] };

export function EntryDialog({
  board,
  draft,
  rooms,
  onClose,
  onSaved,
  onStale,
}: {
  board: ScheduleBoard;
  draft: EntryDraft;
  rooms: { _id: string; name: string; capacity: number | null }[];
  onClose: () => void;
  onSaved: (warnings: string[]) => void;
  onStale: () => void;
}) {
  const t = useTranslations("schedule.board.entry");
  const tb = useTranslations("schedule.board");
  const locale = useLocale();
  const issueText = useIssueText();
  const courses = usePlatformCourses({ limit: 100 });
  const instructors = useInstructors();
  const groups = useStudentGroups();
  const actions = useScheduleBoardActions(board);
  const check = useCheckEntry();
  const initial = draft.entry;
  const workDays = orderedDays(board.settings.workDays);
  const num = (value: number) => new Intl.NumberFormat(locale === "en" ? "en-GB" : "ar-EG").format(value);

  const [course, setCourse] = useState(initial.course ?? "");
  const [instructor, setInstructor] = useState(initial.instructor ?? "");
  const [group, setGroup] = useState(initial.group ?? "");
  const [mode, setMode] = useState(initial.mode ?? (rooms.length ? "IN_PERSON" : "ONLINE"));
  const [room, setRoom] = useState(initial.room ?? rooms[0]?._id ?? "");
  const [url, setUrl] = useState(initial.url ?? "");
  const [title, setTitle] = useState(draft.id ? (initial.title ?? "") : "");
  const [notes, setNotes] = useState(initial.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [weekly, setWeekly] = useState(!initial.once);
  const seq = useRef(1);
  const [slots, setSlots] = useState<Slot[]>(() => [
    {
      key: "s0",
      weekday: initial.weekday ?? workDays[0] ?? 6,
      date: initial.once ?? nextDateFor(initial.weekday ?? 6),
      start: initial.start ?? board.settings.dayStart,
      duration: initial.durationMin ?? board.settings.defaultDurationMin,
    },
  ]);
  const active = weekly && !draft.id ? slots : slots.slice(0, 1);

  const courseRow = (courses.data?.data ?? []).find((row) => row._id === course);
  const durations = useMemo(() => {
    const list: number[] = [];
    for (let value = board.settings.step; value <= 300; value += board.settings.step) list.push(value);
    return list;
  }, [board.settings.step]);

  const inputOf = (slot: Slot): BoardEntryInput => ({
    weekday: weekly ? slot.weekday : weekdayOfDate(slot.date),
    start: slot.start,
    durationMin: slot.duration,
    mode,
    room: mode === "IN_PERSON" ? room || null : null,
    url: mode === "ONLINE" ? url.trim() || null : null,
    course: course || null,
    instructor: course ? (courseRow?.instructors?.[0] ?? null) : instructor || null,
    group: group || null,
    title: title.trim() || null,
    notes: notes.trim() || null,
    once: weekly ? null : slot.date,
  });
  const ready = (mode === "ONLINE" ? Boolean(url.trim()) : Boolean(room)) && Boolean(course || title.trim());
  const key = JSON.stringify(active.map((slot) => ({ ...inputOf(slot), title: null, notes: null, url: url.trim() ? "x" : null })));

  const [results, setResults] = useState<Record<string, CheckResult>>({});
  const [checking, setChecking] = useState(false);
  const run = useRef(0);
  useEffect(() => {
    if (!ready) return;
    const id = ++run.current;
    const timer = setTimeout(() => {
      setChecking(true);
      void Promise.all(
        active.map((slot) => {
          const input = inputOf(slot);
          return check
            .mutateAsync({ board: board._id, entry: draft.id ?? null, input: { ...input, url: input.url ?? "https://x.invalid" } })
            .then((result) => [slot.key, result] as const)
            .catch(() => [slot.key, { issues: [], suggestions: [] }] as const);
        }),
      ).then((rows) => {
        if (id !== run.current) return;
        setResults(Object.fromEntries(rows));
        setChecking(false);
      });
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready, board.revision]);

  const clashOf = (index: number): number | null => {
    const shape = (slot: Slot, i: number) => ({ ...inputOf(slot), _id: `slot-${i}` });
    for (let j = 0; j < index; j += 1) {
      const kinds = blockingKinds(shape(active[index], index), [shape(active[j], j)], board.settings);
      if (kinds.some((kind) => kind === "room" || kind === "instructor" || kind === "group")) return j + 1;
    }
    return null;
  };

  const perSlot = active.map((slot, index) => {
    const result = results[slot.key];
    const issues = result?.issues ?? [];
    const blocks = issues.filter((row) => row.severity === "block");
    return {
      slot,
      checked: Boolean(result),
      blocks,
      warns: issues.filter((row) => row.severity === "warn"),
      suggestions: blocks.length ? (result?.suggestions ?? []) : [],
      clash: clashOf(index),
    };
  });
  const blocked = perSlot.some((row) => row.blocks.length > 0 || row.clash !== null);
  const allChecked = perSlot.every((row) => row.checked);
  const roomName = (id: string | null) => (id ? (rooms.find((row) => row._id === id)?.name ?? "") : tb("online"));

  const patch = (slotKey: string, changes: Partial<Slot>) =>
    setSlots((current) => current.map((slot) => (slot.key === slotKey ? { ...slot, ...changes } : slot)));
  const addSlot = () =>
    setSlots((current) => {
      const last = current[current.length - 1];
      const next = workDays.find((day) => !current.some((slot) => slot.weekday === day)) ?? last.weekday;
      return [...current, { ...last, key: `s${seq.current++}`, weekday: next, date: nextDateFor(next) }];
    });

  const save = async () => {
    setError(null);
    let revision = board.revision;
    const warnings: string[] = [];
    for (const [index, slot] of active.entries()) {
      try {
        const result = await actions.saveEntry.mutateAsync({ entry: draft.id ?? null, input: inputOf(slot), revision });
        revision = result.board.revision;
        warnings.push(...result.warnings.map(issueText));
      } catch (failure) {
        if (failure instanceof ApiError && failure.code === "SCHEDULE_BOARD_STALE") return onStale();
        setError(
          active.length > 1 ? `${t("slot", { n: num(index + 1) })}: ${(failure as Error).message}` : (failure as Error).message,
        );
        return;
      }
    }
    onSaved(warnings);
  };

  const status: { tone: "muted" | "ok" | "bad"; text: string; busy?: boolean } = error
    ? { tone: "bad", text: error }
    : !ready
      ? { tone: "muted", text: t("waiting") }
      : checking || !allChecked
        ? { tone: "muted", text: t("checking"), busy: true }
        : blocked
          ? { tone: "bad", text: t("blocked") }
          : { tone: "ok", text: active.length > 1 ? t("okAll") : t("ok") };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="border-b px-6 pt-5 pb-4">
          <DialogTitle className="text-lg font-semibold">{draft.id ? t("edit") : t("new")}</DialogTitle>
          <DialogDescription>{t("subtitle")}</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <Section icon={IconBook2} title={t("sectionClass")}>
            <Field>
              <FieldLabel htmlFor="be-course">{t("course")}</FieldLabel>
              <CoursePicker
                id="be-course"
                value={course}
                courses={courses.data?.data ?? []}
                instructors={instructors.data ?? []}
                onChange={(next) => {
                  setCourse(next);
                  const row = (courses.data?.data ?? []).find((item) => item._id === next);
                  setInstructor(row?.instructors?.[0] ?? "");
                }}
              />
            </Field>
            <div className={cn("grid grid-cols-1 gap-3", !course && "sm:grid-cols-2")}>
              {course ? null : (
                <Field>
                  <FieldLabel htmlFor="be-instructor">{t("instructor")}</FieldLabel>
                  <NativeSelect id="be-instructor" className="h-10" value={instructor} onChange={(event) => setInstructor(event.target.value)}>
                    <option value="">{t("noInstructor")}</option>
                    {(instructors.data ?? []).map((row) => (
                      <option key={row._id} value={row._id}>
                        {row.name}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              )}
              <Field>
                <FieldLabel htmlFor="be-group">{t("group")}</FieldLabel>
                <NativeSelect id="be-group" className="h-10" value={group} onChange={(event) => setGroup(event.target.value)}>
                  <option value="">{t("allGroups")}</option>
                  {(groups.data ?? []).map((row) => (
                    <option key={row._id} value={row._id}>
                      {row.name}
                      {row.stats?.members ? ` (${num(row.stats.members)})` : ""}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
          </Section>

          <Section icon={IconClock} title={t("sectionTime")}>
            <label
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors",
                weekly && "border-primary/40 bg-primary/5",
              )}
            >
              <span className="flex items-start gap-2.5">
                <IconRepeat className={cn("mt-0.5 size-5 shrink-0", weekly ? "text-primary" : "text-muted-foreground")} />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium">{t("weeklyTitle")}</span>
                  <span className="block text-xs leading-relaxed text-muted-foreground">{weekly ? t("weeklyHint") : t("onceHint")}</span>
                </span>
              </span>
              <Switch checked={weekly} onCheckedChange={setWeekly} />
            </label>

            <div className="space-y-2.5">
              {perSlot.map((row, index) => (
                <SlotCard
                  key={row.slot.key}
                  label={active.length > 1 ? t("slot", { n: num(index + 1) }) : null}
                  until={t("until", { time: clock(timeOf(minutesOf(row.slot.start) + row.slot.duration), locale) })}
                  removeLabel={t("removeSlot")}
                  onRemove={index > 0 ? () => setSlots((current) => current.filter((slot) => slot.key !== row.slot.key)) : null}
                  tone={row.blocks.length || row.clash ? "bad" : row.checked && ready ? "ok" : "idle"}
                >
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {weekly ? (
                      <Field>
                        <FieldLabel htmlFor={`be-day-${row.slot.key}`}>{t("day")}</FieldLabel>
                        <NativeSelect
                          id={`be-day-${row.slot.key}`}
                          className="h-10"
                          value={row.slot.weekday}
                          onChange={(event) => patch(row.slot.key, { weekday: Number(event.target.value) })}
                        >
                          {workDays.map((day) => (
                            <option key={day} value={day}>
                              {dayName(day, locale)}
                            </option>
                          ))}
                        </NativeSelect>
                      </Field>
                    ) : (
                      <Field>
                        <FieldLabel htmlFor={`be-date-${row.slot.key}`}>{t("date")}</FieldLabel>
                        <Input
                          id={`be-date-${row.slot.key}`}
                          type="date"
                          className="h-10"
                          min={todayKey()}
                          value={row.slot.date}
                          onChange={(event) => event.target.value && patch(row.slot.key, { date: event.target.value })}
                        />
                        <FieldDescription>{dayName(weekdayOfDate(row.slot.date), locale)}</FieldDescription>
                      </Field>
                    )}
                    <Field>
                      <FieldLabel htmlFor={`be-start-${row.slot.key}`}>{t("start")}</FieldLabel>
                      <NativeSelect
                        id={`be-start-${row.slot.key}`}
                        className="h-10"
                        value={row.slot.start}
                        onChange={(event) => patch(row.slot.key, { start: event.target.value })}
                      >
                        {rowsOf(board.settings).map((time) => (
                          <option key={time} value={time}>
                            {clock(time, locale)}
                          </option>
                        ))}
                      </NativeSelect>
                    </Field>
                    <Field>
                      <FieldLabel htmlFor={`be-duration-${row.slot.key}`}>{t("duration")}</FieldLabel>
                      <NativeSelect
                        id={`be-duration-${row.slot.key}`}
                        className="h-10"
                        value={row.slot.duration}
                        onChange={(event) => patch(row.slot.key, { duration: Number(event.target.value) })}
                      >
                        {durations.map((value) => (
                          <option key={value} value={value}>
                            {durationLabel(value, locale)}
                          </option>
                        ))}
                      </NativeSelect>
                    </Field>
                  </div>

                  {row.clash || row.blocks.length || row.warns.length ? (
                    <div className="mt-3 space-y-1.5 text-[13px]">
                      {row.clash ? <Notice tone="bad">{t("slotClash", { n: num(row.clash) })}</Notice> : null}
                      {row.blocks.map((issue, i) => (
                        <Notice key={`b${i}`} tone="bad">
                          {issueText(issue)}
                        </Notice>
                      ))}
                      {row.warns.map((issue, i) => (
                        <Notice key={`w${i}`} tone="warn">
                          {issueText(issue)}
                        </Notice>
                      ))}
                      {row.suggestions.length ? (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-xs text-muted-foreground">{t("suggest")}</span>
                          {row.suggestions.map((slot) => (
                            <button
                              key={`${slot.weekday}-${slot.start}-${slot.room}`}
                              type="button"
                              className="rounded-full border border-primary/30 bg-primary/5 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
                              onClick={() => {
                                patch(row.slot.key, { start: slot.start, ...(weekly ? { weekday: slot.weekday } : {}) });
                                if (slot.room) {
                                  setRoom(slot.room);
                                  setMode("IN_PERSON");
                                }
                              }}
                            >
                              {dayName(slot.weekday, locale)}، {clock(slot.start, locale)}، {roomName(slot.room)}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </SlotCard>
              ))}

              {weekly && !draft.id ? (
                <button
                  type="button"
                  onClick={addSlot}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-primary/40 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary/5"
                >
                  <IconPlus className="size-4" />
                  {t("addSlot")}
                </button>
              ) : null}
            </div>
          </Section>

          <Section icon={IconMapPin} title={t("sectionPlace")}>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("mode")}>
              {(rooms.length ? (["IN_PERSON", "ONLINE"] as const) : (["ONLINE"] as const)).map((value) => {
                const on = mode === value;
                const Icon = value === "ONLINE" ? IconVideo : IconMapPin;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setMode(value)}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                      on ? "border-primary bg-primary/5 text-primary" : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    <Icon className="size-4" />
                    {value === "ONLINE" ? t("onlineMode") : t("inPerson")}
                  </button>
                );
              })}
            </div>
            {mode === "IN_PERSON" ? (
              <Field>
                <FieldLabel htmlFor="be-room">{t("room")}</FieldLabel>
                <NativeSelect id="be-room" className="h-10" value={room} onChange={(event) => setRoom(event.target.value)}>
                  {rooms.map((row) => (
                    <option key={row._id} value={row._id}>
                      {row.name}
                      {row.capacity ? ` (${num(row.capacity)})` : ""}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            ) : (
              <Field>
                <FieldLabel htmlFor="be-url">{t("url")}</FieldLabel>
                <Input id="be-url" dir="ltr" className="h-10" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://" />
                <FieldDescription>{t("urlHint")}</FieldDescription>
              </Field>
            )}
          </Section>

          <Section icon={IconCalendarEvent} title={t("sectionMore")}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="be-title">{t("title")}</FieldLabel>
                <Input id="be-title" className="h-10" value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} />
                <FieldDescription>{t("titleHint")}</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="be-notes">{t("notes")}</FieldLabel>
                <Input id="be-notes" className="h-10" value={notes} maxLength={500} onChange={(event) => setNotes(event.target.value)} />
              </Field>
            </div>
          </Section>

          {draft.id ? (
            <div className="flex flex-wrap items-center gap-2 border-t pt-4 text-sm">
              {confirmDelete ? (
                <>
                  <span>{t("confirmDelete")}</span>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={actions.deleteEntry.isPending}
                    onClick={() =>
                      actions.deleteEntry.mutate(draft.id!, {
                        onSuccess: () => onSaved([]),
                        onError: (failure) =>
                          failure instanceof ApiError && failure.code === "SCHEDULE_BOARD_STALE" ? onStale() : setError(failure.message),
                      })
                    }
                  >
                    {t("delete")}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                    {t("cancel")}
                  </Button>
                </>
              ) : (
                <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setConfirmDelete(true)}>
                  <IconTrash />
                  {t("delete")}
                </Button>
              )}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 border-t bg-muted/30 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p
            role="status"
            className={cn(
              "flex h-9 min-w-0 items-center gap-2 rounded-lg px-3 text-[13px] font-medium",
              status.tone === "ok" && "bg-success/10 text-success",
              status.tone === "bad" && "bg-destructive/10 text-destructive",
              status.tone === "muted" && "text-muted-foreground",
            )}
          >
            {status.busy ? (
              <Spinner className="size-3.5 shrink-0" />
            ) : status.tone === "ok" ? (
              <IconCircleCheck className="size-4 shrink-0" />
            ) : status.tone === "bad" ? (
              <IconAlertTriangle className="size-4 shrink-0" />
            ) : null}
            <span className="truncate">{status.text}</span>
          </p>
          <span className="flex shrink-0 justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button onClick={() => void save()} disabled={actions.saveEntry.isPending || blocked}>
              {actions.saveEntry.isPending ? <Spinner className="size-3.5" /> : null}
              {t("save")}
            </Button>
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof IconClock; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-primary" aria-hidden="true" />
        {title}
      </h3>
      {children}
    </section>
  );
}

function SlotCard({
  label,
  until,
  removeLabel,
  onRemove,
  tone,
  children,
}: {
  label: string | null;
  until: string;
  removeLabel: string;
  onRemove: (() => void) | null;
  tone: "idle" | "ok" | "bad";
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-s-[3px] bg-card p-3.5 transition-colors",
        tone === "ok" && "border-s-success",
        tone === "bad" && "border-destructive/40 border-s-destructive",
        tone === "idle" && "border-s-primary/40",
      )}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted-foreground">{label}</span>
        <span className="flex items-center gap-1">
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{until}</span>
          {onRemove ? (
            <button
              type="button"
              aria-label={removeLabel}
              title={removeLabel}
              onClick={onRemove}
              className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <IconX className="size-4" />
            </button>
          ) : null}
        </span>
      </div>
      {children}
    </div>
  );
}

function Notice({ tone, children }: { tone: "bad" | "warn"; children: React.ReactNode }) {
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-lg px-2.5 py-1.5",
        tone === "bad" ? "bg-destructive/8 text-destructive" : "bg-warning/10 text-warning",
      )}
    >
      <IconAlertTriangle className="mt-0.5 size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function weekdayOfDate(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}

function nextDateFor(weekday: number): string {
  const today = todayKey();
  const base = new Date(`${today}T00:00:00Z`);
  const shift = (weekday - base.getUTCDay() + 7) % 7;
  return new Date(base.getTime() + shift * 86_400_000).toISOString().slice(0, 10);
}
