"use client";

import { useFormatter, useTranslations } from "next-intl";
import { type TablerIcon, IconCalendarCheck, IconDatabase, IconEye, IconFlame, IconMoon } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { formatBytes } from "@/lib/utils/format-bytes";

export function MediaInsights({ days, files, bytes, activeDays }: { days: string[]; files: number[]; bytes: number[]; activeDays: number }) {
  const t = useTranslations("mediaLibrary");
  const format = useFormatter();
  const number = (value: number) => format.number(value);
  const dateOf = (index: number) => (days[index] ? format.dateTime(new Date(`${days[index]}T12:00:00`), { year: "numeric", month: "long", day: "numeric" }) : "");

  const peakIndex = (values: number[]) => values.reduce((best, value, index) => (value > 0 && value >= (values[best] ?? 0) ? index : best), -1);
  const busiest = peakIndex(files);
  const heaviest = peakIndex(bytes);
  const totalBytes = bytes.reduce((sum, value) => sum + value, 0);
  const ratio = days.length ? activeDays / days.length : 0;

  const rows: { icon: TablerIcon; label: string; value: React.ReactNode; aside: string; progress?: number }[] = [
    { icon: IconFlame, label: t("insights.busiest"), value: busiest >= 0 ? t("insights.files", { count: files[busiest] }) : "—", aside: busiest >= 0 ? dateOf(busiest) : "" },
    {
      icon: IconDatabase,
      label: t("insights.heaviest"),
      value: heaviest >= 0 ? <span dir="ltr">{formatBytes(bytes[heaviest], number)}</span> : "—",
      aside: heaviest >= 0 ? dateOf(heaviest) : "",
    },
    {
      icon: IconCalendarCheck,
      label: t("insights.activeDays"),
      value: (
        <span dir="ltr">
          {number(activeDays)} / {number(days.length)}
        </span>
      ),
      aside: format.number(ratio, { style: "percent", maximumFractionDigits: 0 }),
      progress: ratio,
    },
    {
      icon: IconMoon,
      label: t("insights.dailyStorage"),
      value: <span dir="ltr">{formatBytes(activeDays ? totalBytes / activeDays : 0, number)}</span>,
      aside: t("insights.perActiveDay"),
    },
  ];

  return (
    <section className="flex h-full flex-col rounded-2xl border bg-card">
      <h2 className="flex items-center gap-2.5 border-b px-5 py-4 text-base font-semibold">
        <IconEye className="size-5 shrink-0 text-primary" aria-hidden="true" />
        {t("insights.title")}
      </h2>

      <ul className="flex flex-1 flex-col justify-between gap-3 p-5">
        {rows.map((row) => (
          <li key={row.label} className="rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <IconBadge icon={row.icon} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-muted-foreground">{row.label}</p>
                <p className="mt-0.5 truncate text-sm font-semibold tabular-nums">{row.value}</p>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{row.aside}</span>
            </div>
            {row.progress !== undefined && (
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(1, row.progress) * 100}%` }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
