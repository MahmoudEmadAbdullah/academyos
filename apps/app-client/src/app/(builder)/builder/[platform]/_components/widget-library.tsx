"use client";

import { useTranslations } from "next-intl";
import { IconPlus } from "@easy-edu/icons";

import { WidgetIcon } from "./widget-icon";
import { WidgetThumb } from "./widget-thumb";
import type { PageSection, ThemeWidget } from "@/lib/types/platforms";

interface Props {
  catalog: ThemeWidget[];
  sections: PageSection[];
  busy?: boolean;
  onAdd: (widgetKey: string) => void;
  insertAt?: number | null;
  onCancelInsert?: () => void;
}

export function WidgetLibrary({
  catalog,
  sections,
  busy,
  onAdd,
  insertAt = null,
  onCancelInsert,
}: Props) {
  const t = useTranslations("theme");

  const used = sections.reduce<Record<string, number>>((counts, section) => {
    counts[section.widget] = (counts[section.widget] ?? 0) + 1;
    return counts;
  }, {});

  return (
    <div>
      {insertAt !== null && (
        <div className="mb-2.5 flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-xs text-accent-foreground">
          <IconPlus className="size-3.5 shrink-0 [stroke-width:2.5]" />
          <span className="flex-1">{t("insertingAt", { position: insertAt + 1 })}</span>
          {onCancelInsert && (
            <button
              type="button"
              onClick={onCancelInsert}
              className="shrink-0 font-medium underline underline-offset-2"
            >
              {t("insertAtEnd")}
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {catalog.map((widget) => {
          const count = used[widget.key] ?? 0;
          const atLimit = widget.maxInstances != null && count >= widget.maxInstances;

          return (
            <button
              key={widget.key}
              type="button"
              disabled={busy || atLimit}
              title={atLimit ? t("atLimit", { max: widget.maxInstances ?? 0 }) : t("addSection")}
              onClick={() => onAdd(widget.key)}
              className="group overflow-hidden rounded-xl border bg-card text-start transition-all hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-45 motion-reduce:hover:translate-y-0"
            >
              <WidgetThumb widget={widget.key} />
              <span className="flex items-center gap-1.5 border-t px-2 py-1.5">
                <WidgetIcon className="size-4" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{widget.name}</span>
                  {count > 0 && (
                    <span className="block truncate text-[11px] text-muted-foreground">{t("usedCount", { count })}</span>
                  )}
                </span>
                <IconPlus className="size-3.5 shrink-0 text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
