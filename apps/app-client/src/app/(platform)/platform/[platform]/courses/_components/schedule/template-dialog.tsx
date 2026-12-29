"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconPlus, IconTrash } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { useStudentGroups } from "../../../students/_hooks/use-access";
import { usePlatformCourses } from "../../_hooks/use-platform-courses";
import {
  type SaveScheduleTemplateInput,
  type ScheduleSlot,
  type ScheduleTemplate,
  TEMPLATE_LIMITS,
  useRooms,
} from "../../_hooks/use-schedule-templates";

const WEEK = [6, 0, 1, 2, 3, 4, 5];
const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

export function TemplateDialog({
  open,
  initial,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial: ScheduleTemplate | null;
  pending: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (input: SaveScheduleTemplateInput) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-2xl">{open && <TemplateForm initial={initial} pending={pending} error={error} onClose={onClose} onSubmit={onSubmit} />}</DialogContent>
    </Dialog>
  );
}

function TemplateForm({
  initial,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  initial: ScheduleTemplate | null;
  pending: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (input: SaveScheduleTemplateInput) => void;
}) {
  const t = useTranslations("schedule.templates");
  const format = useFormatter();
  const { scoped } = usePlatform();
  const courses = usePlatformCourses({ limit: 100 });
  const groups = useStudentGroups();
  const roomList = useRooms();

  const [title, setTitle] = useState(initial?.title ?? "");
  const [course, setCourse] = useState(initial?.course ?? "");
  const [group, setGroup] = useState(initial?.group ?? "");
  const [mode, setMode] = useState(initial?.mode ?? "IN_PERSON");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [room, setRoom] = useState(initial?.room ?? "");
  const [place, setPlace] = useState(initial?.place ?? "");
  const [slots, setSlots] = useState<ScheduleSlot[]>(initial?.slots ?? [{ weekday: 6, start: "18:00", durationMin: 60 }]);
  const [startsOn, setStartsOn] = useState(initial?.startsOn ?? today());
  const [endsOn, setEndsOn] = useState(initial?.endsOn ?? plusDays(90));
  const [holidays, setHolidays] = useState((initial?.holidays ?? []).join(", "));
  const [remind, setRemind] = useState(initial?.remind ?? true);

  const rooms = roomList.data ?? [];
  const weekday = (day: number) => format.dateTime(new Date(Date.UTC(2026, 10, 15 + day)), { weekday: "long", timeZone: "UTC" });
  const setSlot = (index: number, patch: Partial<ScheduleSlot>) => setSlots((rows) => rows.map((row, at) => (at === index ? { ...row, ...patch } : row)));
  const valid = title.trim() && slots.length && startsOn && endsOn && (!scoped || course) && (mode === "ONLINE" ? /^https?:\/\//.test(url) : room || place.trim());

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({
          id: initial?._id ?? null,
          title: title.trim(),
          notes: initial?.notes ?? "",
          course: course || null,
          group: group || null,
          mode,
          url: mode === "ONLINE" ? url.trim() : null,
          place: mode === "IN_PERSON" ? place.trim() || null : null,
          room: mode === "IN_PERSON" ? room || null : null,
          slots,
          startsOn,
          endsOn,
          holidays: holidays.split(/[\s,،]+/).map((day) => day.trim()).filter(Boolean),
          remind,
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>{initial ? t("editTitle") : t("newTitle")}</DialogTitle>
        <DialogDescription>{t("hint")}</DialogDescription>
      </DialogHeader>

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="tpl-title">{t("title")}</FieldLabel>
          <Input id="tpl-title" value={title} maxLength={TEMPLATE_LIMITS.title} placeholder={t("titlePlaceholder")} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="tpl-course">{t("course")}</FieldLabel>
            <NativeSelect id="tpl-course" value={course} onChange={(event) => setCourse(event.target.value)}>
              {!scoped && <option value="">{t("noCourse")}</option>}
              {scoped && !course && <option value="">{t("choose")}</option>}
              {(courses.data?.data ?? []).map((row) => (
                <option key={row._id} value={row._id}>
                  {row.title}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="tpl-group">{t("group")}</FieldLabel>
            <NativeSelect id="tpl-group" value={group} onChange={(event) => setGroup(event.target.value)}>
              <option value="">{t("noGroup")}</option>
              {(groups.data ?? []).map((row) => (
                <option key={row._id} value={row._id}>
                  {row.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>

        <Field>
          <FieldLabel>{t("slots")}</FieldLabel>
          <div className="space-y-2">
            {slots.map((slot, index) => (
              <div key={index} className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2">
                <NativeSelect aria-label={t("day")} value={slot.weekday} onChange={(event) => setSlot(index, { weekday: Number(event.target.value) })}>
                  {WEEK.map((day) => (
                    <option key={day} value={day}>
                      {weekday(day)}
                    </option>
                  ))}
                </NativeSelect>
                <Input aria-label={t("time")} type="time" dir="ltr" value={slot.start} onChange={(event) => setSlot(index, { start: event.target.value })} />
                <NativeSelect aria-label={t("duration")} value={slot.durationMin} onChange={(event) => setSlot(index, { durationMin: Number(event.target.value) })}>
                  {[45, 60, 90, 120, 150, 180].map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {t("minutes", { count: minutes })}
                    </option>
                  ))}
                </NativeSelect>
                <Button type="button" size="icon-sm" variant="ghost" aria-label={t("removeSlot")} disabled={slots.length === 1} onClick={() => setSlots((rows) => rows.filter((_, at) => at !== index))}>
                  <IconTrash />
                </Button>
              </div>
            ))}
            {slots.length < TEMPLATE_LIMITS.slots && (
              <Button type="button" size="sm" variant="outline" onClick={() => setSlots((rows) => [...rows, { ...rows[rows.length - 1] }])}>
                <IconPlus data-icon="inline-start" />
                {t("addSlot")}
              </Button>
            )}
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="tpl-from">{t("startsOn")}</FieldLabel>
            <Input id="tpl-from" type="date" dir="ltr" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="tpl-to">{t("endsOn")}</FieldLabel>
            <Input id="tpl-to" type="date" dir="ltr" value={endsOn} onChange={(event) => setEndsOn(event.target.value)} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="tpl-holidays">{t("holidays")}</FieldLabel>
          <Input id="tpl-holidays" dir="ltr" value={holidays} placeholder="2026-12-25, 2027-01-07" onChange={(event) => setHolidays(event.target.value)} />
          <FieldDescription>{t("holidaysHint")}</FieldDescription>
        </Field>

        <Field>
          <FieldLabel>{t("mode")}</FieldLabel>
          <div className="flex h-10 rounded-lg bg-muted p-0.5">
            {(["IN_PERSON", "ONLINE"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setMode(option)}
                className={`flex-1 rounded-[7px] text-sm font-medium transition-colors ${mode === option ? "bg-background shadow-sm" : "text-muted-foreground"}`}
              >
                {t(option === "ONLINE" ? "online" : "inPerson")}
              </button>
            ))}
          </div>
        </Field>
        {mode === "ONLINE" ? (
          <Field>
            <FieldLabel htmlFor="tpl-url">{t("url")}</FieldLabel>
            <Input id="tpl-url" dir="ltr" value={url} placeholder="https://" onChange={(event) => setUrl(event.target.value)} />
          </Field>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="tpl-room">{t("room")}</FieldLabel>
              <NativeSelect id="tpl-room" value={room} disabled={!rooms.length} onChange={(event) => setRoom(event.target.value)}>
                <option value="">{t("noRoom")}</option>
                {rooms.map((row) => (
                  <option key={row._id} value={row._id}>
                    {row.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="tpl-place">{t("place")}</FieldLabel>
              <Input id="tpl-place" value={place} placeholder={room ? t("placeAuto") : ""} onChange={(event) => setPlace(event.target.value)} />
            </Field>
          </div>
        )}
        <label className="flex items-center justify-between gap-3 text-sm">
          {t("remind")}
          <Switch checked={remind} onCheckedChange={setRemind} />
        </label>
      </FieldGroup>

      {error && <FieldError>{error}</FieldError>}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={pending || !valid}>
          {pending && <Spinner data-icon="inline-start" />}
          {t("saveDraft")}
        </Button>
      </DialogFooter>
    </form>
  );
}
