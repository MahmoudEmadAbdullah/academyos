"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconPlus, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";

import { ROOM_LIMITS, type Room, useSaveRooms } from "../../../_hooks/use-schedule-templates";
import {
  BOARD_GAPS,
  BOARD_MAX_BREAKS,
  BOARD_STEPS,
  type BoardSettings,
  type ScheduleBoard,
  TERM_NAME_MAX,
  useScheduleBoardActions,
} from "../../../_hooks/use-schedule-board";
import {
  clock,
  dayName,
  durationLabel,
  minutesOf,
  timeOf,
  WEEK_ORDER,
} from "./board-math";

const TIMES = Array.from({ length: 37 }, (_, index) =>
  timeOf(6 * 60 + index * 30),
).map((time) => (time === "24:00" ? "24:00" : time));

export function BoardSettingsDialog({
  board,
  rooms: current,
  onClose,
}: {
  board: ScheduleBoard;
  rooms: Room[];
  onClose: () => void;
}) {
  const t = useTranslations("schedule.board.settingsDialog");
  const te = useTranslations("schedule.board.entry");
  const tt = useTranslations("schedule.terms");
  const locale = useLocale();
  const actions = useScheduleBoardActions(board);
  const saveRooms = useSaveRooms();
  const [settings, setSettings] = useState<BoardSettings>(board.settings);
  const [colorBy, setColorBy] = useState(board.colorBy);
  const [name, setName] = useState(board.name);
  const [startsOn, setStartsOn] = useState(board.startsOn ?? "");
  const [endsOn, setEndsOn] = useState(board.endsOn ?? "");
  const [remind, setRemind] = useState(board.remind);
  const [rooms, setRooms] = useState<
    { id: string | null; name: string; capacity: number | null }[]
  >(
    current.map((row) => ({
      id: row._id,
      name: row.name,
      capacity: row.capacity,
    })),
  );
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<BoardSettings>) =>
    setSettings((current) => ({ ...current, ...patch }));
  const durations = Array.from(
    { length: Math.floor(240 / settings.step) },
    (_, index) => (index + 1) * settings.step,
  );
  const pending =
    actions.saveSettings.isPending || saveRooms.isPending;

  const save = async () => {
    setError(null);
    try {
      const changed =
        JSON.stringify(rooms) !==
        JSON.stringify(
          current.map((row) => ({
            id: row._id,
            name: row.name,
            capacity: row.capacity,
          })),
        );
      if (changed) {
        await saveRooms.mutateAsync(
          rooms
            .filter((row) => row.name.trim())
            .map((row) => ({
              id: row.id ?? null,
              name: row.name.trim(),
              capacity: row.capacity,
            })),
        );
      }
      await actions.saveSettings.mutateAsync({
        settings: {
          ...settings,
          defaultDurationMin:
            settings.defaultDurationMin % settings.step
              ? settings.step * 3
              : settings.defaultDurationMin,
        },
        colorBy,
        ...(name.trim() ? { name: name.trim() } : {}),
        startsOn: startsOn || null,
        endsOn: endsOn || null,
        remind,
      });
      onClose();
    } catch (failure) {
      setError((failure as Error).message);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <Field>
            <FieldLabel>{t("days")}</FieldLabel>
            <div className="flex flex-wrap gap-1.5">
              {WEEK_ORDER.map((day) => {
                const on = settings.workDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      set({
                        workDays: on
                          ? settings.workDays.filter((value) => value !== day)
                          : [...settings.workDays, day],
                      })
                    }
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-sm",
                      on
                        ? "border-primary bg-primary/10 font-medium text-primary"
                        : "text-muted-foreground",
                    )}
                  >
                    {dayName(day, locale)}
                  </button>
                );
              })}
            </div>
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="bs-start">{t("dayStart")}</FieldLabel>
              <NativeSelect
                id="bs-start"
                value={settings.dayStart}
                onChange={(event) => set({ dayStart: event.target.value })}
              >
                {TIMES.filter((time) => time !== "24:00").map((time) => (
                  <option key={time} value={time}>
                    {clock(time, locale)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="bs-end">{t("dayEnd")}</FieldLabel>
              <NativeSelect
                id="bs-end"
                value={settings.dayEnd}
                onChange={(event) => set({ dayEnd: event.target.value })}
              >
                {TIMES.filter(
                  (time) => minutesOf(time) > minutesOf(settings.dayStart),
                ).map((time) => (
                  <option key={time} value={time}>
                    {time === "24:00"
                      ? clock("00:00", locale)
                      : clock(time, locale)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>

          <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="bs-step">{t("step")}</FieldLabel>
              <NativeSelect
                id="bs-step"
                value={settings.step}
                onChange={(event) => set({ step: Number(event.target.value) })}
              >
                {BOARD_STEPS.map((value) => (
                  <option key={value} value={value}>
                    {durationLabel(value, locale)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="bs-duration">{t("duration")}</FieldLabel>
              <NativeSelect
                id="bs-duration"
                value={settings.defaultDurationMin}
                onChange={(event) =>
                  set({ defaultDurationMin: Number(event.target.value) })
                }
              >
                {durations.map((value) => (
                  <option key={value} value={value}>
                    {durationLabel(value, locale)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="bs-gap">{t("gap")}</FieldLabel>
              <NativeSelect
                id="bs-gap"
                value={settings.gapMin}
                onChange={(event) =>
                  set({ gapMin: Number(event.target.value) })
                }
              >
                {BOARD_GAPS.map((value) => (
                  <option key={value} value={value}>
                    {value ? durationLabel(value, locale) : t("gapNone")}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">{t("gapHint")}</p>

          <Field>
            <FieldLabel>{t("breaks")}</FieldLabel>
            <div className="space-y-2">
              {settings.breaks.map((row, index) => (
                <div key={index} className="flex items-center gap-2">
                  {(["start", "end"] as const).map((edge) => (
                    <NativeSelect
                      key={edge}
                      value={row[edge]}
                      onChange={(event) =>
                        set({
                          breaks: settings.breaks.map((item, i) =>
                            i === index
                              ? { ...item, [edge]: event.target.value }
                              : item,
                          ),
                        })
                      }
                      className="w-32"
                    >
                      {TIMES.map((time) => (
                        <option key={time} value={time}>
                          {clock(time === "24:00" ? "00:00" : time, locale)}
                        </option>
                      ))}
                    </NativeSelect>
                  ))}
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() =>
                      set({
                        breaks: settings.breaks.filter((_, i) => i !== index),
                      })
                    }
                    aria-label={t("breaks")}
                  >
                    <IconTrash />
                  </Button>
                </div>
              ))}
              {settings.breaks.length < BOARD_MAX_BREAKS ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    set({
                      breaks: [
                        ...settings.breaks,
                        { start: "13:30", end: "14:00" },
                      ],
                    })
                  }
                >
                  <IconPlus />
                  {t("addBreak")}
                </Button>
              ) : null}
            </div>
          </Field>

          <Field>
            <FieldLabel>{t("rooms")}</FieldLabel>
            <div className="space-y-2">
              {rooms.map((row, index) => (
                <div
                  key={row.id ?? `new-${index}`}
                  className="flex items-center gap-2"
                >
                  <Input
                    value={row.name}
                    maxLength={ROOM_LIMITS.name}
                    placeholder={t("roomName")}
                    onChange={(event) =>
                      setRooms(
                        rooms.map((item, i) =>
                          i === index
                            ? { ...item, name: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                  <Input
                    type="number"
                    min={1}
                    className="w-28"
                    value={row.capacity ?? ""}
                    placeholder={t("capacity")}
                    onChange={(event) =>
                      setRooms(
                        rooms.map((item, i) =>
                          i === index
                            ? {
                                ...item,
                                capacity: event.target.value
                                  ? Number(event.target.value)
                                  : null,
                              }
                            : item,
                        ),
                      )
                    }
                  />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() =>
                      setRooms(rooms.filter((_, i) => i !== index))
                    }
                    aria-label={t("rooms")}
                  >
                    <IconTrash />
                  </Button>
                </div>
              ))}
              {rooms.length < ROOM_LIMITS.perPlatform ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setRooms([
                      ...rooms,
                      { id: null, name: "", capacity: null },
                    ])
                  }
                >
                  <IconPlus />
                  {t("addRoomBtn")}
                </Button>
              ) : null}
            </div>
          </Field>

          <Field>
            <FieldLabel htmlFor="bs-name">{tt("name")}</FieldLabel>
            <Input id="bs-name" value={name} maxLength={TERM_NAME_MAX} placeholder={tt("namePlaceholder")} onChange={(event) => setName(event.target.value)} />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="bs-from">
                {t("term")} — {t("startsOn")}
              </FieldLabel>
              <Input
                id="bs-from"
                type="date"
                value={startsOn}
                onChange={(event) => setStartsOn(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="bs-to">
                {t("term")} — {t("endsOn")}
              </FieldLabel>
              <Input
                id="bs-to"
                type="date"
                value={endsOn}
                onChange={(event) => setEndsOn(event.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="bs-color">{t("colorBy")}</FieldLabel>
              <NativeSelect
                id="bs-color"
                value={colorBy}
                onChange={(event) =>
                  setColorBy(event.target.value as typeof colorBy)
                }
              >
                <option value="INSTRUCTOR">{t("colorInstructor")}</option>
                <option value="COURSE">{t("colorCourse")}</option>
              </NativeSelect>
            </Field>
            <label className="flex items-center gap-3 self-end pb-2 text-sm">
              <Switch checked={remind} onCheckedChange={setRemind} />
              {t("remind")}
            </label>
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {te("cancel")}
          </Button>
          <Button
            onClick={save}
            disabled={pending || !settings.workDays.length}
          >
            {pending ? <Spinner className="size-3.5" /> : null}
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
