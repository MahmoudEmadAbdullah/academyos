"use client";

import { useState } from "react";
import { useNow, useTranslations } from "next-intl";
import { IconHourglassHigh, IconInfinity, IconLibrary, IconPackage, IconSchool } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { toMinor } from "@academyos/frontend-shared/hooks/core/use-money-format";
import type { Offer, OfferScope } from "@/lib/types/commerce";
import { fromLocalInput, toLocalInput } from "@/lib/utils/datetime-local";

import { usePlatformCourses } from "../../_hooks/use-platform-courses";
import type { SaveOfferInput } from "../../_hooks/use-offers";

const BUNDLE_MIN = 2;
const BUNDLE_MAX = 50;

const EARLY_MAX_DAYS = 365;

const DURATIONS = [30, 90, 180, 365] as const;

export function OfferDialog({
  open,
  initial,
  currency,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial: Offer | null;
  currency: string | null;
  pending: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (input: SaveOfferInput) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {open && <OfferForm initial={initial} currency={currency} pending={pending} error={error} onSubmit={onSubmit} />}
      </DialogContent>
    </Dialog>
  );
}

function OfferForm({
  initial,
  currency,
  pending,
  error,
  onSubmit,
}: {
  initial: Offer | null;
  currency: string | null;
  pending: boolean;
  error?: string | null;
  onSubmit: (input: SaveOfferInput) => void;
}) {
  const t = useTranslations("offers");
  const courses = usePlatformCourses({ limit: 100 });
  const now = useNow({ updateInterval: 60_000 }).getTime();

  const [title, setTitle] = useState(initial?.title ?? "");
  const [scope, setScope] = useState<OfferScope>(initial?.scope ?? "COURSE");
  const [course, setCourse] = useState(initial?.course?._id ?? "");
  const [bundle, setBundle] = useState<string[]>(() => initial?.courses.map((row) => row._id) ?? []);
  const [price, setPrice] = useState(initial ? String(initial.priceMinor / 100) : "");
  const initialDuration = initial ? (initial.durationDays === null ? "life" : String(initial.durationDays)) : "30";
  const preset = ["life", ...DURATIONS.map(String)].includes(initialDuration);
  const [duration, setDuration] = useState(preset ? initialDuration : "custom");
  const [customDays, setCustomDays] = useState(preset ? "" : initialDuration);
  const [active, setActive] = useState(initial?.active ?? true);
  const [early, setEarly] = useState(() => !!initial?.earlyEndsAt && Date.parse(initial.earlyEndsAt) > now);
  const [earlyPrice, setEarlyPrice] = useState(early && initial?.earlyPriceMinor ? String(initial.earlyPriceMinor / 100) : "");
  const [earlyEnds, setEarlyEnds] = useState(early ? toLocalInput(initial?.earlyEndsAt) : "");

  const priceMinor = toMinor(price);
  const days = duration === "life" ? null : Number(duration === "custom" ? customDays : duration);
  const earlyMinor = early ? toMinor(earlyPrice) : null;
  const earlyIso = early ? fromLocalInput(earlyEnds) : null;
  const earlyProblem = !early
    ? null
    : !earlyMinor || !priceMinor || earlyMinor >= priceMinor
      ? "earlyPriceInvalid"
      : !earlyIso || Date.parse(earlyIso) <= now
        ? "earlyEndsPast"
        : Date.parse(earlyIso) - now > EARLY_MAX_DAYS * 86_400_000
          ? "earlyEndsFar"
          : null;
  const valid =
    !earlyProblem &&
    title.trim() &&
    priceMinor &&
    (scope === "ALL" || (scope === "COURSE" ? course : bundle.length >= BUNDLE_MIN)) &&
    (days === null || (Number.isInteger(days) && days >= 1 && days <= 3650));

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid || !priceMinor) return;
        onSubmit({
          offer: initial?._id,
          title: title.trim(),
          scope,
          course: scope === "COURSE" ? course : null,
          courses: scope === "BUNDLE" ? bundle : null,
          priceMinor,
          durationDays: days,
          active,
          earlyPriceMinor: early ? earlyMinor : null,
          earlyEndsAt: early ? earlyIso : null,
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>{initial ? t("editTitle") : t("newTitle")}</DialogTitle>
      </DialogHeader>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t("scope")}>
        {(
          [
            ["COURSE", IconSchool, t("scopeCourse"), t("scopeCourseHint")],
            ["BUNDLE", IconPackage, t("scopeBundle"), t("scopeBundleHint")],
            ["ALL", IconLibrary, t("scopeAll"), t("scopeAllHint")],
          ] as const
        ).map(([value, Icon, label, hint]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={scope === value}
            onClick={() => setScope(value)}
            className={cn(
              "flex flex-col items-start gap-1.5 rounded-xl border p-3 text-start transition-colors hover:border-primary/40",
              scope === value && "border-primary bg-primary/5 ring-1 ring-primary",
            )}
          >
            <Icon className={cn("size-6", scope === value ? "text-primary" : "text-muted-foreground")} />
            <span className="text-sm font-medium">{label}</span>
            <span className="text-xs text-muted-foreground">{hint}</span>
          </button>
        ))}
      </div>

      {scope === "COURSE" && (
        <Field>
          <FieldLabel htmlFor="offer-course">{t("course")}</FieldLabel>
          <NativeSelect id="offer-course" value={course} required onChange={(event) => setCourse(event.target.value)}>
            <option value="" disabled>
              {courses.isPending ? t("loadingCourses") : t("chooseCourse")}
            </option>
            {courses.data?.data.map((row) => (
              <option key={row._id} value={row._id}>
                {row.title}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}

      {scope === "BUNDLE" && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t("bundleCourses")}</legend>
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border p-2">
            {courses.isPending && <p className="p-1 text-sm text-muted-foreground">{t("loadingCourses")}</p>}
            {courses.data?.data.map((row) => {
              const checked = bundle.includes(row._id);
              return (
                <label key={row._id} className="flex items-center gap-2 rounded-md p-1.5 text-sm hover:bg-muted/50">
                  <Checkbox
                    checked={checked}
                    disabled={!checked && bundle.length >= BUNDLE_MAX}
                    onCheckedChange={(next) =>
                      setBundle((list) => (next ? [...list, row._id] : list.filter((id) => id !== row._id)))
                    }
                  />
                  <span className="min-w-0 flex-1 truncate">{row.title}</span>
                  {row.status === "DRAFT" && <span className="text-xs text-muted-foreground">{t("draft")}</span>}
                </label>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            {bundle.length < BUNDLE_MIN ? t("bundleMin", { count: BUNDLE_MIN }) : t("bundleHint")}
          </p>
        </fieldset>
      )}

      <Field>
        <FieldLabel htmlFor="offer-title">{t("titleField")}</FieldLabel>
        <Input
          id="offer-title"
          value={title}
          maxLength={80}
          required
          placeholder={t(
            scope === "ALL" ? "titlePlaceholderAll" : scope === "BUNDLE" ? "titlePlaceholderBundle" : "titlePlaceholder",
          )}
          onChange={(event) => setTitle(event.target.value)}
        />
        <FieldDescription>{t("titleHint")}</FieldDescription>
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="offer-price">{t("price")}</FieldLabel>
          <div className="relative" dir="ltr">
            <Input
              id="offer-price"
              inputMode="decimal"
              dir="ltr"
              value={price}
              required
              placeholder="250"
              className="pe-14 text-start text-base font-medium tabular-nums"
              onChange={(event) => setPrice(event.target.value)}
            />
            <span className="pointer-events-none absolute inset-y-0 end-3 grid place-items-center text-xs font-medium text-muted-foreground">
              {currency ?? "—"}
            </span>
          </div>
        </Field>

        <Field>
          <FieldLabel htmlFor="offer-duration">{t("duration")}</FieldLabel>
          <NativeSelect id="offer-duration" value={duration} onChange={(event) => setDuration(event.target.value)}>
            {DURATIONS.map((value) => (
              <option key={value} value={value}>
                {t(`durations.d${value}`)}
              </option>
            ))}
            <option value="life">{t("lifetime")}</option>
            <option value="custom">{t("custom")}</option>
          </NativeSelect>
        </Field>
      </div>

      {duration === "custom" && (
        <Field>
          <FieldLabel htmlFor="offer-days">{t("customDays")}</FieldLabel>
          <Input
            id="offer-days"
            type="number"
            min={1}
            max={3650}
            dir="ltr"
            value={customDays}
            required
            onChange={(event) => setCustomDays(event.target.value)}
          />
        </Field>
      )}

      {duration === "life" && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <IconInfinity className="size-4" />
          {t("lifetimeHint")}
        </p>
      )}

      <div className={cn("rounded-xl border p-3 transition-colors", early && "border-primary/40 bg-primary/5")}>
        <label className="flex items-center justify-between gap-3">
          <span className="flex items-start gap-2.5">
            <IconHourglassHigh className={cn("mt-0.5 size-6 shrink-0", early ? "text-primary" : "text-muted-foreground")} />
            <span className="space-y-0.5">
              <span className="block text-sm font-medium">{t("earlyField")}</span>
              <span className="block text-xs text-muted-foreground">{t("earlyHint")}</span>
            </span>
          </span>
          <Switch checked={early} onCheckedChange={setEarly} />
        </label>

        {early && (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="offer-early-price">{t("earlyPrice")}</FieldLabel>
              <div className="relative" dir="ltr">
                <Input
                  id="offer-early-price"
                  inputMode="decimal"
                  dir="ltr"
                  value={earlyPrice}
                  required
                  placeholder="199"
                  className="pe-14 text-start font-medium tabular-nums"
                  onChange={(event) => setEarlyPrice(event.target.value)}
                />
                <span className="pointer-events-none absolute inset-y-0 end-3 grid place-items-center text-xs font-medium text-muted-foreground">
                  {currency ?? "—"}
                </span>
              </div>
            </Field>
            <Field>
              <FieldLabel htmlFor="offer-early-ends">{t("earlyEnds")}</FieldLabel>
              <Input
                id="offer-early-ends"
                type="datetime-local"
                dir="ltr"
                value={earlyEnds}
                required
                onChange={(event) => setEarlyEnds(event.target.value)}
              />
            </Field>
            <p className={cn("text-xs sm:col-span-2", earlyProblem && (earlyPrice || earlyEnds) ? "text-destructive" : "text-muted-foreground")}>
              {earlyProblem && (earlyPrice || earlyEnds) ? t(earlyProblem, { days: EARLY_MAX_DAYS }) : t("earlyHow")}
            </p>
          </div>
        )}
      </div>

      <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
        <span className="space-y-0.5">
          <span className="block text-sm font-medium">{t("activeField")}</span>
          <span className="block text-xs text-muted-foreground">{t("activeHint")}</span>
        </span>
        <Switch checked={active} onCheckedChange={setActive} />
      </label>

      {initial && <p className="text-xs text-muted-foreground">{t("snapshotHint")}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>{t("cancel")}</DialogClose>
        <Button type="submit" disabled={pending || !valid}>
          {pending && <Spinner data-icon="inline-start" />}
          {initial ? t("save") : t("create")}
        </Button>
      </DialogFooter>
    </form>
  );
}
