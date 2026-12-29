"use client";

import { useState } from "react";
import Link from "next/link";
import { useNow, useTranslations } from "next-intl";
import { IconAlertTriangle, IconLink, IconMapPin, IconRepeat, IconTrash, IconUsers, IconVideo } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { fromLocalInput, toLocalInput } from "@/lib/utils/datetime-local";
import { platformHref } from "@/lib/utils/platform-path";

import { type MeetingProvider, useMeetingApps } from "../../../apps/_hooks/use-meeting-apps";

import { usePlatformCourses } from "../../_hooks/use-platform-courses";
import { type ClassSession, type ClassSessionMode, type SaveClassSessionInput, SESSION_LIMITS } from "../../_hooks/use-class-sessions";
import { useStudentGroups } from "../../../students/_hooks/use-access";

const DURATIONS = [30, 45, 60, 90, 120, 180] as const;

export function SessionDialog({
  open,
  initial,
  defaultStart,
  pending,
  error,
  onClose,
  onSubmit,
  onDelete,
  onStatus,
}: {
  open: boolean;
  initial: ClassSession | null;
  defaultStart: string | null;
  pending: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (input: SaveClassSessionInput) => void;
  onDelete: (session: ClassSession, following: boolean) => void;
  onStatus?: (session: ClassSession, action: "cancel" | "restore" | "reschedule") => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {open && (
          <SessionForm
            initial={initial}
            defaultStart={defaultStart}
            pending={pending}
            error={error}
            onSubmit={onSubmit}
            onDelete={onDelete}
            onStatus={onStatus}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function SessionForm({
  initial,
  defaultStart,
  pending,
  error,
  onSubmit,
  onDelete,
  onStatus,
}: {
  initial: ClassSession | null;
  defaultStart: string | null;
  pending: boolean;
  error?: string | null;
  onSubmit: (input: SaveClassSessionInput) => void;
  onDelete: (session: ClassSession, following: boolean) => void;
  onStatus?: (session: ClassSession, action: "cancel" | "restore" | "reschedule") => void;
}) {
  const t = useTranslations("schedule");
  const courses = usePlatformCourses({ limit: 100 });
  const now = useNow({ updateInterval: 60_000 }).getTime();
  const groups = useStudentGroups();

  const [title, setTitle] = useState(initial?.title ?? "");
  const [course, setCourse] = useState(initial?.course?._id ?? "");
  const [group, setGroup] = useState(initial?.group?._id ?? "");
  const [startsAt, setStartsAt] = useState(toLocalInput(initial?.startsAt ?? defaultStart));
  const initialDuration = String(initial?.durationMin ?? 60);
  const preset = DURATIONS.map(String).includes(initialDuration);
  const [duration, setDuration] = useState(preset ? initialDuration : "custom");
  const [customMinutes, setCustomMinutes] = useState(preset ? "" : initialDuration);
  const [mode, setMode] = useState<ClassSessionMode>(initial?.mode ?? "ONLINE");
  const [url, setUrl] = useState(initial?.meetingProvider ? "" : (initial?.url ?? ""));
  const { subdomain, can } = usePlatform();
  const meetingApps = useMeetingApps();
  const sources = (meetingApps.data ?? []).filter(
    (app) => (app.connection && app.connection.status === "CONNECTED") || app.provider === initial?.meetingProvider,
  );
  const [source, setSource] = useState<MeetingProvider | "LINK">(initial?.meetingProvider ?? "LINK");
  const sourceApp = source === "LINK" ? null : (meetingApps.data?.find((app) => app.provider === source) ?? null);
  const [place, setPlace] = useState(initial?.place ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [remind, setRemind] = useState(initial?.remind ?? true);
  const [repeat, setRepeat] = useState(false);
  const [weeks, setWeeks] = useState("8");

  const iso = fromLocalInput(startsAt);
  const minutes = Number(duration === "custom" ? customMinutes : duration);
  const weeksCount = repeat ? Number(weeks) : 1;
  const problem = !title.trim()
    ? null
    : !iso
      ? "startRequired"
      : !initial && Date.parse(iso) <= now
        ? "startPast"
        : !(Number.isInteger(minutes) && minutes >= SESSION_LIMITS.minDurationMin && minutes <= SESSION_LIMITS.maxDurationMin)
          ? "durationInvalid"
          : mode === "ONLINE" && source === "LINK" && !/^https?:\/\/\S+$/i.test(url.trim())
            ? "urlInvalid"
            : mode === "IN_PERSON" && !place.trim()
              ? "placeRequired"
              : repeat && !(Number.isInteger(weeksCount) && weeksCount >= 2 && weeksCount <= SESSION_LIMITS.maxRepeatWeeks)
                ? "weeksInvalid"
                : null;
  const valid = Boolean(title.trim()) && !problem;
  const touched = (problem === "urlInvalid" && url) || (problem === "placeRequired" && place) || (problem && problem !== "urlInvalid" && problem !== "placeRequired");

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid || !iso) return;
        onSubmit({
          id: initial?._id ?? null,
          title: title.trim(),
          notes: notes.trim() || null,
          course: course || null,
          group: group || null,
          startsAt: iso,
          durationMin: minutes,
          mode,
          url: mode === "ONLINE" && source === "LINK" ? url.trim() : null,
          meetingProvider: mode === "ONLINE" && source !== "LINK" ? source : null,
          place: mode === "IN_PERSON" ? place.trim() : null,
          remind,
          repeatWeeks: initial ? null : weeksCount,
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>{initial ? t("editTitle") : t("newTitle")}</DialogTitle>
      </DialogHeader>

      <Field>
        <FieldLabel htmlFor="session-title">{t("titleField")}</FieldLabel>
        <Input
          id="session-title"
          value={title}
          maxLength={SESSION_LIMITS.title}
          required
          placeholder={t("titlePlaceholder")}
          onChange={(event) => setTitle(event.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="session-start">{t("startsAt")}</FieldLabel>
          <Input id="session-start" type="datetime-local" dir="ltr" value={startsAt} required onChange={(event) => setStartsAt(event.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="session-duration">{t("duration")}</FieldLabel>
          <NativeSelect id="session-duration" value={duration} onChange={(event) => setDuration(event.target.value)}>
            {DURATIONS.map((value) => (
              <option key={value} value={value}>
                {t("minutes", { count: value })}
              </option>
            ))}
            <option value="custom">{t("custom")}</option>
          </NativeSelect>
        </Field>
      </div>

      {duration === "custom" && (
        <Field>
          <FieldLabel htmlFor="session-minutes">{t("customMinutes")}</FieldLabel>
          <Input
            id="session-minutes"
            type="number"
            dir="ltr"
            min={SESSION_LIMITS.minDurationMin}
            max={SESSION_LIMITS.maxDurationMin}
            value={customMinutes}
            required
            onChange={(event) => setCustomMinutes(event.target.value)}
          />
        </Field>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t("mode")}>
        {(
          [
            ["ONLINE", IconVideo, t("online"), t("onlineHint")],
            ["IN_PERSON", IconMapPin, t("inPerson"), t("inPersonHint")],
          ] as const
        ).map(([value, Icon, label, hint]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={mode === value}
            onClick={() => setMode(value)}
            className={cn(
              "flex items-start gap-2.5 rounded-xl border p-3 text-start transition-colors hover:border-primary/40",
              mode === value && "border-primary bg-primary/5 ring-1 ring-primary",
            )}
          >
            <Icon className={cn("mt-0.5 size-6 shrink-0", mode === value ? "text-primary" : "text-muted-foreground")} />
            <span className="space-y-0.5">
              <span className="block text-sm font-medium">{label}</span>
              <span className="block text-xs text-muted-foreground">{hint}</span>
            </span>
          </button>
        ))}
      </div>

      {mode === "ONLINE" ? (
        <div className="space-y-3">
          {sources.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t("linkSource")}>
              {(["LINK", ...sources.map((app) => app.provider)] as const).map((value) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  role="radio"
                  aria-checked={source === value}
                  variant={source === value ? "default" : "outline"}
                  onClick={() => setSource(value)}
                >
                  {value === "LINK" && <IconLink data-icon="inline-start" />}
                  {t(`source.${value}`)}
                </Button>
              ))}
            </div>
          )}

          {source === "LINK" ? (
            <Field>
              <FieldLabel htmlFor="session-url">{t("url")}</FieldLabel>
              <Input
                id="session-url"
                type="url"
                dir="ltr"
                value={url}
                maxLength={SESSION_LIMITS.url}
                required
                placeholder="https://meet.google.com/…"
                onChange={(event) => setUrl(event.target.value)}
              />
              <FieldDescription>
                {t("urlHint")}{" "}
                {meetingApps.data && sources.length === 0 && (
                  <Link href={platformHref(subdomain, "/apps")} className="font-medium text-primary hover:underline">
                    {t("connectApps")}
                  </Link>
                )}
              </FieldDescription>
            </Field>
          ) : (
            <div className="space-y-2 rounded-xl border bg-muted/40 p-3 text-sm">
              <p>
                {initial?.meetingProvider === source
                  ? t("meetingKept", { name: t(`source.${source}`) })
                  : t(repeat ? "meetingCreateMany" : "meetingCreate", { name: t(`source.${source}`), account: sourceApp?.connection?.email ?? "" })}
              </p>
              {initial?.meetingProvider === source && initial.url && (
                <a href={initial.url} target="_blank" rel="noreferrer" dir="ltr" className="block truncate text-xs text-primary hover:underline">
                  {initial.url}
                </a>
              )}
              {sourceApp?.connection?.freeTier && Number.isFinite(minutes) && minutes > sourceApp.freeLimitMin && (
                <p className="flex items-start gap-1.5 text-amber-700 dark:text-amber-400">
                  <IconAlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {t("freeLimitWarning", { minutes: sourceApp.freeLimitMin })}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <Field>
          <FieldLabel htmlFor="session-place">{t("place")}</FieldLabel>
          <Input
            id="session-place"
            value={place}
            maxLength={SESSION_LIMITS.place}
            required
            placeholder={t("placePlaceholder")}
            onChange={(event) => setPlace(event.target.value)}
          />
        </Field>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="session-course">{t("course")}</FieldLabel>
          <NativeSelect id="session-course" value={course} onChange={(event) => setCourse(event.target.value)}>
            <option value="">{t("anyCourse")}</option>
            {courses.data?.data.map((row) => (
              <option key={row._id} value={row._id}>
                {row.title}
              </option>
            ))}
          </NativeSelect>
        </Field>
        {groups.data && (
          <Field>
            <FieldLabel htmlFor="session-group">{t("group")}</FieldLabel>
            <NativeSelect id="session-group" value={group} onChange={(event) => setGroup(event.target.value)}>
              <option value="">{t("anyGroup")}</option>
              {groups.data.map((row) => (
                <option key={row._id} value={row._id}>
                  {row.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">{t(course && group ? "audienceBoth" : course ? "audienceCourse" : group ? "audienceGroup" : "audienceAll")}</p>

      <Field>
        <FieldLabel htmlFor="session-notes">{t("notes")}</FieldLabel>
        <Textarea
          id="session-notes"
          rows={2}
          value={notes}
          maxLength={SESSION_LIMITS.notes}
          placeholder={t("notesPlaceholder")}
          onChange={(event) => setNotes(event.target.value)}
        />
      </Field>

      <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
        <span className="space-y-0.5">
          <span className="block text-sm font-medium">{t("remind")}</span>
          <span className="block text-xs text-muted-foreground">{t("remindHint")}</span>
        </span>
        <Switch checked={remind} onCheckedChange={setRemind} />
      </label>

      {!initial && (
        <div className={cn("rounded-xl border p-3 transition-colors", repeat && "border-primary/40 bg-primary/5")}>
          <label className="flex items-center justify-between gap-3">
            <span className="flex items-start gap-2.5">
              <IconRepeat className={cn("mt-0.5 size-6 shrink-0", repeat ? "text-primary" : "text-muted-foreground")} />
              <span className="space-y-0.5">
                <span className="block text-sm font-medium">{t("repeat")}</span>
                <span className="block text-xs text-muted-foreground">{t("repeatHint")}</span>
              </span>
            </span>
            <Switch checked={repeat} onCheckedChange={setRepeat} />
          </label>
          {repeat && (
            <Field className="mt-3">
              <FieldLabel htmlFor="session-weeks">{t("weeks")}</FieldLabel>
              <Input
                id="session-weeks"
                type="number"
                dir="ltr"
                min={2}
                max={SESSION_LIMITS.maxRepeatWeeks}
                value={weeks}
                required
                onChange={(event) => setWeeks(event.target.value)}
              />
            </Field>
          )}
        </div>
      )}

      {problem && touched ? <p className="text-sm text-destructive">{t(`problem.${problem}`, { max: SESSION_LIMITS.maxRepeatWeeks })}</p> : null}
      {error && <p className="text-sm text-destructive">{error}</p>}

      <DialogFooter className="sm:justify-between">
        {initial ? (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={() => onDelete(initial, false)}>
              <IconTrash data-icon="inline-start" />
              {initial.repeating ? t("deleteOne") : t("delete")}
            </Button>
            {initial.repeating && (
              <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => onDelete(initial, true)}>
                {t("deleteFollowing")}
              </Button>
            )}
            {initial.status !== "CANCELLED" && can("PLATFORM_ATTENDANCE_READ") && (
              <Button type="button" variant="outline" size="sm" nativeButton={false} render={<Link href={platformHref(subdomain, `/courses/schedule/${initial._id}`)} />}>
                <IconUsers data-icon="inline-start" />
                {t("attendance")}
              </Button>
            )}
            {onStatus &&
              (initial.status === "CANCELLED" ? (
                <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => onStatus(initial, "restore")}>
                  {t("status.restore")}
                </Button>
              ) : (
                <>
                  <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => onStatus(initial, "cancel")}>
                    {t("status.cancel")}
                  </Button>
                  <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => onStatus(initial, "reschedule")}>
                    {t("status.reschedule")}
                  </Button>
                </>
              ))}
          </div>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <DialogClose render={<Button type="button" variant="outline" />}>{t("cancel")}</DialogClose>
          <Button type="submit" disabled={pending || !valid}>
            {pending && <Spinner data-icon="inline-start" />}
            {initial ? t("save") : t("create")}
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}
