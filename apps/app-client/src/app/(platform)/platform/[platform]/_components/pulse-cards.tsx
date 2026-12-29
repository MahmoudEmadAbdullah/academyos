"use client";

import Link from "next/link";
import { IconBuildingBank, IconCalendarTime, IconCash, IconCashOff, IconClipboardCheck, IconListCheck, IconUsers, type TablerIcon } from "@easy-edu/icons";
import { useFormatter, useTranslations } from "next-intl";

import { ChangeBadge } from "@/components/common/analytics/change-badge";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { platformHref } from "@/lib/utils/platform-path";

import { type OverviewPulse, useOverviewPulse } from "../_hooks/use-overview-pulse";

type CardKey = "collected" | "drawer" | "attendanceToday" | "attendanceWeek" | "sessions" | "unpaid" | "toGrade" | "students";

type Card = {
  key: CardKey;
  icon: TablerIcon;
  href: string;
  value: string;
  sub: string;
  meter?: number | null;
  segments?: { value: number; className: string }[];
  change?: { value: number | null; hasValue: boolean };
  empty: boolean;
};

const ORDER: Record<"scoped" | "manager" | "staff", CardKey[]> = {
  scoped: ["students", "sessions", "toGrade", "attendanceWeek"],
  manager: ["collected", "attendanceWeek", "sessions", "unpaid"],
  staff: ["drawer", "attendanceToday", "sessions", "unpaid", "students", "toGrade", "attendanceWeek"],
};

export function PulseCards({ subdomain }: { subdomain: string }) {
  const t = useTranslations("overview.pulse");
  const { scoped, can } = usePlatform();
  const pulse = useOverviewPulse();
  const build = useCards();

  if (pulse.isError) return null;
  const mode = scoped ? "scoped" : pulse.data?.collected ? "manager" : "staff";
  const cards = pulse.data ? ORDER[mode].map((key) => build(key, pulse.data)).filter((card): card is Card => Boolean(card)).slice(0, 4) : [];
  if (pulse.data && (!cards.length || (!pulse.data.center && cards.every((card) => card.empty) && can("PLATFORM_ANALYTICS_READ")))) return null;

  return (
    <section className="space-y-3">
      <header className="px-1">
        <h2 className="text-base font-semibold">{t(scoped ? "titleScoped" : "title")}</h2>
        <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
      </header>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {pulse.isPending
          ? [0, 1, 2, 3].map((index) => <Skeleton key={index} className="h-[7.25rem] rounded-2xl" />)
          : cards.map((card) => (
              <Link
                key={card.key}
                href={platformHref(subdomain, card.href)}
                className="group relative overflow-hidden rounded-2xl border bg-card p-3.5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-primary/8 to-transparent opacity-0 transition-opacity group-hover:opacity-100"
                />
                <span className="relative flex items-center gap-2 text-xs text-muted-foreground">
                  <card.icon className="size-5 shrink-0 text-icon transition-colors group-hover:text-primary" aria-hidden="true" />
                  <span className="truncate">{t(`card.${card.key}${card.key === "students" && scoped ? "Scoped" : ""}`)}</span>
                </span>
                <span className="relative mt-2 flex items-baseline justify-between gap-2">
                  <span className="truncate text-xl font-semibold leading-[1.5]">{card.value}</span>
                  {card.change ? <ChangeBadge change={card.change.value} hasValue={card.change.hasValue} className="shrink-0" /> : null}
                </span>
                <span className="relative mt-1 block truncate text-xs text-muted-foreground">{card.sub}</span>
                <span className="relative mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
                  {card.segments ? (
                    <span className="flex h-full gap-0.5">
                      {card.segments
                        .filter((segment) => segment.value > 0)
                        .map((segment, index) => (
                          <span key={index} className={segment.className} style={{ flex: segment.value }} />
                        ))}
                    </span>
                  ) : card.meter != null ? (
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(2, Math.min(1, card.meter) * 100)}%` }} />
                  ) : null}
                </span>
              </Link>
            ))}
      </div>
    </section>
  );
}

function useCards() {
  const t = useTranslations("overview.pulse");
  const format = useFormatter();
  const money = useMoneyFormat();
  const percent = (value: number | null) => (value == null ? "—" : format.number(value, { style: "percent", maximumFractionDigits: 0 }));
  const amount = (minor: number, currency: string | null) => (currency ? money(minor, currency) : format.number(minor / 100));

  return (key: CardKey, pulse: OverviewPulse): Card | null => {
    switch (key) {
      case "collected": {
        const row = pulse.collected;
        if (!row) return null;
        return {
          key,
          icon: IconCash,
          href: "/payments/report",
          value: amount(row.amountMinor, row.currency),
          sub: row.rate == null ? t("sub.collectedNoDue") : t("sub.collected", { rate: percent(row.rate) }),
          meter: row.rate,
          change: { value: row.change == null ? null : row.change * 100, hasValue: row.amountMinor > 0 },
          empty: !row.amountMinor && !row.count,
        };
      }
      case "drawer": {
        const row = pulse.drawer;
        if (!row) return null;
        return {
          key,
          icon: IconBuildingBank,
          href: "/payments/cash",
          value: amount(row.amountMinor, row.currency),
          sub: row.count ? t("sub.drawer", { count: row.count }) : t("sub.drawerEmpty"),
          empty: !row.count,
        };
      }
      case "attendanceToday": {
        const row = pulse.attendanceToday;
        if (!row) return null;
        return {
          key,
          icon: IconListCheck,
          href: "/students/attendance",
          value: row.marked ? t("of", { present: format.number(row.present), marked: format.number(row.marked) }) : "—",
          sub: row.marked ? t("sub.attendanceToday", { rate: percent(row.rate) }) : t("sub.attendanceNone"),
          meter: row.rate,
          empty: !row.marked,
        };
      }
      case "attendanceWeek": {
        const row = pulse.attendanceWeek;
        if (!row) return null;
        return {
          key,
          icon: IconListCheck,
          href: "/students/attendance-sheets",
          value: percent(row.rate),
          sub: row.marked ? t("sub.attendanceWeek", { present: format.number(row.present), marked: format.number(row.marked) }) : t("sub.attendanceNone"),
          meter: row.rate,
          change: { value: row.rate != null && row.previousRate != null ? (row.rate - row.previousRate) * 100 : null, hasValue: row.rate != null },
          empty: !row.marked,
        };
      }
      case "sessions": {
        const row = pulse.sessions;
        if (!row) return null;
        return {
          key,
          icon: IconCalendarTime,
          href: "/courses/schedule",
          value: format.number(row.total),
          sub: row.total
            ? t("sub.sessions", { done: row.done, live: row.live, upcoming: row.upcoming })
            : t("sub.sessionsNone"),
          segments: [
            { value: row.done, className: "bg-primary" },
            { value: row.live, className: "bg-success" },
            { value: row.upcoming, className: "bg-border" },
          ],
          empty: !row.total,
        };
      }
      case "unpaid": {
        const row = pulse.unpaid;
        if (!row) return null;
        return {
          key,
          icon: IconCashOff,
          href: "/payments/unpaid",
          value: amount(row.amountMinor, row.currency),
          sub: row.count ? t("sub.unpaid", { count: row.count }) : t("sub.unpaidNone"),
          empty: !row.count && !row.amountMinor,
        };
      }
      case "toGrade": {
        if (pulse.toGrade == null) return null;
        return {
          key,
          icon: IconClipboardCheck,
          href: "/exams",
          value: format.number(pulse.toGrade),
          sub: pulse.toGrade ? t("sub.toGrade") : t("sub.toGradeNone"),
          empty: !pulse.toGrade,
        };
      }
      case "students": {
        const row = pulse.students;
        if (!row) return null;
        return {
          key,
          icon: IconUsers,
          href: "/students",
          value: format.number(row.active),
          sub: t("sub.students", { count: row.recent }),
          empty: !row.active,
        };
      }
    }
  };
}
