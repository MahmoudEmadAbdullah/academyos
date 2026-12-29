"use client";

import { useTranslations } from "next-intl";
import { IconX } from "@easy-edu/icons";

import { Input } from "@academyos/frontend-shared/components/ui/input";

export type DateRange = { from: string; to: string };

export const cairoToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export function lastDays(days: number): DateRange {
  const to = cairoToday();
  return { from: new Date(Date.parse(`${to}T00:00:00Z`) - (days - 1) * 86_400_000).toISOString().slice(0, 10), to };
}

export function DateRangeFilter({ value, onChange, clearable = true }: { value: DateRange; onChange: (value: DateRange) => void; clearable?: boolean }) {
  const t = useTranslations("common");
  const today = cairoToday();

  const pick = (edge: keyof DateRange, raw: string) => {
    if (raw && (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || raw > today)) return;
    const next = { ...value, [edge]: raw };
    if (next.from && next.to && next.from > next.to) next[edge === "from" ? "to" : "from"] = raw;
    onChange(next);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {(["from", "to"] as const).map((edge) => (
        <label key={edge} className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{t(`date.${edge}`)}</span>
          <Input
            type="date"
            value={value[edge]}
            max={today}
            onChange={(event) => pick(edge, event.target.value)}
            className="h-11 w-40 rounded-xl bg-background text-sm text-foreground"
          />
        </label>
      ))}
      {clearable && (value.from || value.to) && (
        <button
          type="button"
          aria-label={t("date.clear")}
          title={t("date.clear")}
          onClick={() => onChange({ from: "", to: "" })}
          className="grid size-9 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <IconX className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
