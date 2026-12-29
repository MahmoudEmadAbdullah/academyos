"use client";

import { type ReactNode, useState } from "react";
import { useTranslations } from "next-intl";
import { IconArrowRight, IconChevronLeft, IconLayoutList, IconSchool, IconSitemap } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { FieldError } from "@academyos/frontend-shared/components/ui/field";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import { type CatalogPreset, type CourseCategory, useCategoryActions } from "../../_hooks/use-categories";
import { SchoolPicker } from "./school-picker";

export function CatalogSetup({
  existing,
  onTopics,
  onDone,
}: {
  existing: CourseCategory[];
  onTopics: () => void;
  onDone?: () => void;
}) {
  const t = useTranslations("categories");
  const { applyPreset, saveSettings } = useCategoryActions();
  const [step, setStep] = useState<"choose" | "school">("choose");

  const choose = (preset: CatalogPreset) => {
    if (preset === "SCHOOL") return setStep("school");
    saveSettings.mutate({ preset }, { onSuccess: () => (preset === "TOPICS" ? onTopics() : onDone?.()) });
  };

  if (step === "school") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-start gap-3">
          <Button type="button" variant="ghost" size="sm" onClick={() => setStep("choose")}>
            <IconArrowRight data-icon="inline-start" className="ltr:rotate-180" />
            {t("setup.back")}
          </Button>
          <div className="min-w-0 basis-full space-y-0.5 sm:basis-auto sm:flex-1">
            <h2 className="text-lg font-semibold">{t("setup.schoolTitle")}</h2>
            <p className="text-sm text-muted-foreground">{t("setup.schoolHint")}</p>
          </div>
        </div>
        <SchoolPicker
          existing={existing}
          pending={applyPreset.isPending}
          error={applyPreset.error?.message}
          onSubmit={(stages) => applyPreset.mutate(stages, { onSuccess: () => onDone?.() })}
        />
      </div>
    );
  }

  const options: { preset: CatalogPreset; icon: typeof IconSchool; art: ReactNode }[] = [
    { preset: "SCHOOL", icon: IconSchool, art: <SchoolArt /> },
    { preset: "TOPICS", icon: IconSitemap, art: <TopicsArt /> },
    { preset: "NONE", icon: IconLayoutList, art: <FlatArt /> },
  ];

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t("setup.title")}</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("setup.hint")}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {options.map(({ preset, icon: Icon, art }) => {
          const busy = saveSettings.isPending && saveSettings.variables?.preset === preset;
          return (
            <button
              key={preset}
              type="button"
              disabled={saveSettings.isPending}
              onClick={() => choose(preset)}
              className={cn(
                "group flex flex-col overflow-hidden rounded-2xl border bg-card text-start shadow-xs transition-all outline-none",
                "hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60",
              )}
            >
              <div className="border-b bg-gradient-to-br from-primary/[0.08] via-muted/40 to-transparent p-4">{art}</div>
              <div className="flex flex-1 flex-col gap-1.5 p-4">
                <span className="flex items-center gap-2">
                  <Icon className="size-6 shrink-0 text-icon" aria-hidden="true" />
                  <span className="font-semibold">{t(`preset.${preset}.title`)}</span>
                </span>
                <span className="text-sm text-muted-foreground">{t(`preset.${preset}.hint`)}</span>
                <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-medium text-primary">
                  {busy ? <Spinner className="size-4" /> : null}
                  {t(`preset.${preset}.action`)}
                  <IconChevronLeft className="size-4 transition-transform group-hover:-translate-x-0.5 ltr:rotate-180 ltr:group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
      {saveSettings.error && <FieldError>{saveSettings.error.message}</FieldError>}
    </div>
  );
}

function SchoolArt() {
  return (
    <div className="space-y-2" aria-hidden="true">
      <div className="flex gap-1">
        <span className="h-4 w-14 rounded-t-md bg-muted" />
        <span className="h-4 w-14 rounded-t-md bg-muted" />
        <span className="h-4 w-14 rounded-t-md border-b-2 border-primary bg-card" />
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {["١", "٢", "٣"].map((digit) => (
          <span key={digit} className="flex h-9 items-center gap-1.5 rounded-lg border bg-card px-2">
            <span className="text-base font-black text-primary">{digit}</span>
            <span className="h-1.5 flex-1 rounded-full bg-muted" />
          </span>
        ))}
      </div>
    </div>
  );
}

function TopicsArt() {
  return (
    <div className="flex h-[3.75rem] flex-col justify-center gap-2" aria-hidden="true">
      <div className="flex items-center gap-1.5">
        <span className="h-6 w-20 rounded-full bg-primary/80" />
        <span className="h-px flex-1 bg-border" />
      </div>
      <div className="flex flex-wrap gap-1.5 ps-6">
        <span className="h-5 w-14 rounded-full border bg-card" />
        <span className="h-5 w-16 rounded-full border bg-card" />
        <span className="h-5 w-12 rounded-full border bg-card" />
      </div>
    </div>
  );
}

function FlatArt() {
  return (
    <div className="grid h-[3.75rem] grid-cols-3 gap-1.5" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <span key={index} className="flex flex-col gap-1 rounded-lg border bg-card p-1.5">
          <span className="h-5 rounded bg-muted" />
          <span className="h-1.5 w-2/3 rounded-full bg-muted" />
        </span>
      ))}
    </div>
  );
}
