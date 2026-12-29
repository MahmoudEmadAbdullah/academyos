"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconCheck, IconChevronLeft } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { FieldError } from "@academyos/frontend-shared/components/ui/field";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import { type CourseCategory, type PresetStage, useCategoryPresets, usePick } from "../../_hooks/use-categories";
import { CategoryIcon } from "./category-icons";

type Selection = Record<string, number[]>;

const digits = (value: number, locale: string) => value.toLocaleString(locale === "en" ? "en-US" : "ar-EG");

export function SchoolPicker({
  existing,
  pending,
  error,
  onCancel,
  onSubmit,
  submitLabel,
}: {
  existing: CourseCategory[];
  pending: boolean;
  error?: string;
  onCancel?: () => void;
  onSubmit: (stages: { key: string; grades: number[] }[]) => void;
  submitLabel?: string;
}) {
  const t = useTranslations("categories");
  const pick = usePick();
  const presets = useCategoryPresets(true);
  const taken = useMemo(() => new Set(existing.map((item) => item.slug)), [existing]);
  const [selection, setSelection] = useState<Selection>({});
  const [focused, setFocused] = useState<string | null>(null);

  if (presets.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (!presets.data) return <FieldError>{t("loadError")}</FieldError>;

  const stages = presets.data;
  const isTaken = (stage: PresetStage, number: number) => taken.has(stage.grades[number - 1]?.slug ?? "");
  const chosen = (stage: PresetStage) => selection[stage.key] ?? [];

  const toggle = (stage: PresetStage, number: number) => {
    setFocused(stage.key);
    setSelection((current) => {
      const list = current[stage.key] ?? [];
      const next = list.includes(number) ? list.filter((item) => item !== number) : [...list, number].sort((a, b) => a - b);
      return { ...current, [stage.key]: next };
    });
  };

  const toggleAll = (stage: PresetStage) => {
    setFocused(stage.key);
    const free = stage.grades.map((grade) => grade.number).filter((number) => !isTaken(stage, number));
    setSelection((current) => ({ ...current, [stage.key]: chosen(stage).length === free.length ? [] : free }));
  };

  const request = stages
    .filter((stage) => chosen(stage).length)
    .map((stage) => ({ key: stage.key, grades: chosen(stage) }));
  const gradeCount = request.reduce((sum, item) => sum + item.grades.length, 0);

  const previewStages = stages.filter((stage) => chosen(stage).length || stage.grades.some((grade) => isTaken(stage, grade.number)));
  const active = previewStages.find((stage) => stage.key === focused) ?? previewStages[0] ?? null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
      <div className="space-y-3">
        {stages.map((stage) => {
          const free = stage.grades.filter((grade) => !isTaken(stage, grade.number));
          const all = free.length > 0 && chosen(stage).length === free.length;
          return (
            <section key={stage.key} className="rounded-2xl border bg-card p-4 shadow-xs">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <CategoryIcon icon={stage.icon} className="size-6 shrink-0 text-icon" />
                <h3 className="min-w-0 flex-1 font-medium">{pick(stage.name)}</h3>
                {free.length > 0 && (
                  <Button type="button" size="xs" variant="ghost" onClick={() => toggleAll(stage)}>
                    {all ? t("setup.clearStage") : t("setup.allStage")}
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {stage.grades.map((grade) => {
                  const done = isTaken(stage, grade.number);
                  const on = done || chosen(stage).includes(grade.number);
                  return (
                    <button
                      key={grade.number}
                      type="button"
                      aria-pressed={on}
                      disabled={done || pending}
                      title={done ? t("setup.exists") : undefined}
                      onClick={() => toggle(stage, grade.number)}
                      className={cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                        on
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "bg-background text-foreground hover:border-primary/50 hover:bg-primary/5",
                        done && "cursor-default border-primary/30 bg-primary/10 text-primary shadow-none",
                      )}
                    >
                      {on && <IconCheck className="size-3.5" aria-hidden="true" />}
                      {pick(grade.short)}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="flex flex-col gap-3">
        <PreviewCard stages={previewStages} active={active} chosen={chosen} isTaken={isTaken} />

        <div className="mt-auto space-y-2 rounded-2xl border bg-muted/30 p-4">
          <p className="text-sm">
            {gradeCount
              ? t("setup.summary", { stages: request.length, grades: gradeCount })
              : t("setup.summaryEmpty")}
          </p>
          {error && <FieldError>{error}</FieldError>}
          <div className="flex flex-wrap justify-end gap-2">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
                {t("cancel")}
              </Button>
            )}
            <Button type="button" className="min-w-36" disabled={!gradeCount || pending} onClick={() => onSubmit(request)}>
              {pending && <Spinner data-icon="inline-start" />}
              {submitLabel ?? t("setup.create", { count: gradeCount })}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewCard({
  stages,
  active,
  chosen,
  isTaken,
}: {
  stages: PresetStage[];
  active: PresetStage | null;
  chosen: (stage: PresetStage) => number[];
  isTaken: (stage: PresetStage, number: number) => boolean;
}) {
  const t = useTranslations("categories");
  const pick = usePick();
  const locale = useLocale();
  const grades = active ? active.grades.filter((grade) => chosen(active).includes(grade.number) || isTaken(active, grade.number)) : [];

  return (
    <div className="overflow-hidden rounded-2xl border bg-gradient-to-b from-primary/[0.07] via-card to-card shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b bg-card/60 px-4 py-2.5">
        <span className="text-xs font-medium text-muted-foreground">{t("setup.preview")}</span>
        <span className="flex gap-1" aria-hidden="true">
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
        </span>
      </div>

      <div className="space-y-4 p-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-primary">{t("setup.previewEyebrow")}</p>
          <p className="text-xl font-bold tracking-tight">{t("setup.previewTitle")}</p>
        </div>

        {active ? (
          <>
            <div className="flex flex-wrap gap-1.5" role="presentation">
              {stages.map((stage) => (
                <span
                  key={stage.key}
                  className={cn(
                    "rounded-t-lg border-b-2 px-3 py-1.5 text-xs font-medium transition-colors",
                    stage.key === active.key ? "border-primary bg-card text-foreground shadow-xs" : "border-transparent bg-muted/60 text-muted-foreground",
                  )}
                >
                  {pick(stage.name)}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {grades.map((grade) => (
                <div
                  key={grade.number}
                  className="flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5 shadow-xs animate-in fade-in-0 zoom-in-95"
                >
                  <span className="h-8 w-1 shrink-0 rounded-full bg-primary/70" aria-hidden="true" />
                  <span className="text-2xl font-black tabular-nums text-primary">{digits(grade.number, locale)}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{pick(grade.name)}</span>
                  <IconChevronLeft className="size-4 shrink-0 text-muted-foreground rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{t("setup.previewEmpty")}</p>
        )}
      </div>
    </div>
  );
}
