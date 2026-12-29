"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import { CATEGORY_LIMITS, type CatalogPreset, type CatalogSettings, type LocalizedText, useCategoryActions } from "../../_hooks/use-categories";

const PRESETS: CatalogPreset[] = ["SCHOOL", "TOPICS", "NONE"];

export function CatalogSettingsDialog({
  open,
  settings,
  onClose,
}: {
  open: boolean;
  settings: CatalogSettings;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-hidden p-0 sm:max-w-xl">
        {open && <SettingsForm settings={settings} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function SettingsForm({ settings, onDone }: { settings: CatalogSettings; onDone: () => void }) {
  const t = useTranslations("categories");
  const { saveSettings } = useCategoryActions();
  const [preset, setPreset] = useState<CatalogPreset>(settings.preset);
  const [levelOne, setLevelOne] = useState<LocalizedText>(settings.levelOne);
  const [levelTwo, setLevelTwo] = useState<LocalizedText>(settings.levelTwo);
  const presetChanged = preset !== settings.preset;

  return (
    <>
      <DialogHeader className="border-b px-6 pt-5 pb-4">
        <DialogTitle className="text-lg font-semibold">{t("settings.title")}</DialogTitle>
        <DialogDescription>{t("settings.hint")}</DialogDescription>
      </DialogHeader>

      <form
        id="catalog-settings-form"
        className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5"
        onSubmit={(event) => {
          event.preventDefault();
          saveSettings.mutate(presetChanged ? { preset } : { levelOne, levelTwo }, { onSuccess: onDone });
        }}
      >
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">{t("settings.preset")}</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {PRESETS.map((item) => (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={preset === item}
                onClick={() => setPreset(item)}
                className={cn(
                  "rounded-xl border p-3 text-start text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  preset === item ? "border-primary bg-primary/5" : "hover:border-primary/40",
                )}
              >
                <span className="block font-medium">{t(`preset.${item}.title`)}</span>
                <span className="block text-xs text-muted-foreground">{t(`preset.${item}.short`)}</span>
              </button>
            ))}
          </div>
          {presetChanged && <FieldDescription>{t("settings.presetChanged")}</FieldDescription>}
        </fieldset>

        {!presetChanged && (
          <div className="space-y-4">
            <LabelRow label={t("settings.levelOne")} value={levelOne} onChange={setLevelOne} />
            <LabelRow label={t("settings.levelTwo")} value={levelTwo} onChange={setLevelTwo} />
            <FieldDescription>{t("settings.labelsHint")}</FieldDescription>
          </div>
        )}

        {saveSettings.error && <FieldError>{saveSettings.error.message}</FieldError>}
      </form>

      <DialogFooter className="border-t bg-muted/30 px-6 py-3">
        <DialogClose render={<Button variant="outline" type="button" />}>{t("cancel")}</DialogClose>
        <Button type="submit" form="catalog-settings-form" className="min-w-28" disabled={saveSettings.isPending}>
          {saveSettings.isPending && <Spinner data-icon="inline-start" />}
          {t("save")}
        </Button>
      </DialogFooter>
    </>
  );
}

function LabelRow({ label, value, onChange }: { label: string; value: LocalizedText; onChange: (value: LocalizedText) => void }) {
  const t = useTranslations("categories");
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Input
          aria-label={`${label} — ${t("settings.arabic")}`}
          value={value.ar}
          dir="rtl"
          maxLength={CATEGORY_LIMITS.label}
          placeholder={t("settings.arabic")}
          onChange={(event) => onChange({ ...value, ar: event.target.value })}
        />
        <Input
          aria-label={`${label} — ${t("settings.english")}`}
          value={value.en}
          dir="ltr"
          maxLength={CATEGORY_LIMITS.label}
          placeholder={t("settings.english")}
          onChange={(event) => onChange({ ...value, en: event.target.value })}
        />
      </div>
    </Field>
  );
}
