"use client";

import { useTranslations } from "next-intl";

import { SchemaForm } from "./schema-form";
import type { useUpdateThemeSettings } from "../_hooks/use-theme-editor";
import type { ThemeEditorState, WidgetField } from "@/lib/types/platforms";

export function ThemeSettingsPanel({
  editor,
  update,
  onPreviewTokens,
}: {
  editor: ThemeEditorState;
  update: ReturnType<typeof useUpdateThemeSettings>;
  onPreviewTokens?: (tokens: Record<string, unknown>) => void;
}) {
  const t = useTranslations("theme");

  const groups = Object.entries(editor.settingsSchema ?? {}) as [
    string,
    Record<string, WidgetField>,
  ][];

  if (!groups.length) {
    return <p className="p-3 text-xs text-muted-foreground">{t("noThemeSettings")}</p>;
  }

  return (
    <div className="space-y-6 p-3">
      {groups.map(([group, schema]) => {
        const current = (editor.designTokens?.[group] ?? {}) as Record<string, unknown>;

        return (
          <div key={group} className="space-y-3">
            <div className="flex items-center gap-2">
              <p className="text-[11px] font-semibold tracking-wide text-foreground">
                {t.has(`tokenGroup.${group}`) ? t(`tokenGroup.${group}`) : group}
              </p>
              <span className="h-px flex-1 bg-border" />
            </div>

            <SchemaForm
              schema={schema}
              values={current}
              disabled={update.isPending}
              onCommit={(values) => {
                const next = { ...editor.designTokens, [group]: values };

                onPreviewTokens?.(next);
                update.mutate({ designTokens: next });
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
