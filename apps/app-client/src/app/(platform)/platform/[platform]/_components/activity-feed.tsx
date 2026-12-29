"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  IconArrowUpRight,
  IconBook,
  IconCalendarTime,
  IconCash,
  IconListCheck,
  IconSettings,
  IconShieldLock,
  IconUsers,
  type TablerIcon,
} from "@easy-edu/icons";
import { useFormatter, useNow, useTranslations } from "next-intl";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { cn } from "@academyos/frontend-shared/lib/utils";
import { platformHref } from "@/lib/utils/platform-path";

import { usePlatformActions } from "../settings/_hooks/use-team";
import { type ActivityArea, type ActivityChange, type ActivityEntry, type ActivityTab, useOverviewActivity } from "../_hooks/use-overview-activity";

const AREAS: Record<ActivityArea, { icon: TablerIcon; tone: string }> = {
  students: { icon: IconUsers, tone: "text-primary" },
  attendance: { icon: IconListCheck, tone: "text-success" },
  money: { icon: IconCash, tone: "text-warning" },
  content: { icon: IconBook, tone: "text-[var(--coral-500)]" },
  schedule: { icon: IconCalendarTime, tone: "text-[var(--info-600)]" },
  team: { icon: IconShieldLock, tone: "text-destructive" },
  settings: { icon: IconSettings, tone: "text-muted-foreground" },
};

const SHOWN = 5;

export function ActivityFeed({ subdomain }: { subdomain: string }) {
  const t = useTranslations("overview.activity");
  const { access, can } = usePlatform();
  const [tab, setTab] = useState<ActivityTab>("TEAM");
  const [area, setArea] = useState<ActivityArea | "all">("all");
  const [showAll, setShowAll] = useState(false);
  const team = useOverviewActivity("TEAM");
  const query = useOverviewActivity(tab);
  const studentsAllowed = team.data?.pages[0]?.students ?? false;

  const entries = useMemo(() => query.data?.pages.flatMap((page) => page.entries) ?? [], [query.data]);
  const areas = useMemo(() => [...new Set(entries.map((entry) => entry.area))], [entries]);
  const filtered = area === "all" ? entries : entries.filter((entry) => entry.area === area);
  const visible = showAll ? filtered : filtered.slice(0, SHOWN);
  const days = useDays(visible);

  if (team.isError) return null;
  const owner = Boolean(access?.isOwner);

  return (
    <section className="rounded-2xl border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div className="min-w-0 basis-60">
          <h2 className="text-base font-semibold">{t("title")}</h2>
          <p className="text-xs text-muted-foreground">{t(owner ? "subtitleOwner" : access?.scopedCourses ? "subtitleScoped" : "subtitleMember")}</p>
        </div>
        {can("PLATFORM_ANALYTICS_READ") ? (
          <Link href={platformHref(subdomain, "/analytics?tab=activity")} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            {t("all")}
            <IconArrowUpRight className="size-4 rtl:-scale-x-100" />
          </Link>
        ) : null}
      </header>

      {studentsAllowed || areas.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2 border-b px-5 py-3">
          {studentsAllowed ? (
            <div className="inline-flex rounded-full border bg-muted/40 p-0.5">
              {(["TEAM", "STUDENTS"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setTab(value);
                    setArea("all");
                    setShowAll(false);
                  }}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    tab === value ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(`tab.${value}`)}
                </button>
              ))}
            </div>
          ) : null}
          {areas.length > 1 ? (
            <div className="flex flex-wrap gap-1.5">
              <Chip on={area === "all"} onClick={() => setArea("all")}>
                {t("allAreas")}
              </Chip>
              {areas.map((value) => {
                const Icon = (AREAS[value] ?? AREAS.settings).icon;
                return (
                  <Chip key={value} on={area === value} onClick={() => setArea(value)}>
                    <Icon className={cn("size-3.5", (AREAS[value] ?? AREAS.settings).tone)} aria-hidden="true" />
                    {t(`area.${value}`)}
                  </Chip>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {query.isPending ? (
        <div className="space-y-3 p-5">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-11 rounded-lg" />
          ))}
        </div>
      ) : query.isError ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("error")}</p>
      ) : !filtered.length ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t(tab === "TEAM" ? "emptyTeam" : "emptyStudents")}</p>
      ) : (
        <div className="pb-2">
          {days.map(([day, rows]) => (
            <div key={day}>
              <div className="flex items-center gap-3 px-5 pb-1 pt-3 text-xs font-medium text-muted-foreground">
                {day}
                <span className="h-px flex-1 bg-border" />
              </div>
              <ul className="px-2">
                {rows.map((entry) => (
                  <ActivityRow key={entry._id} entry={entry} tab={tab} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {filtered.length > SHOWN || (showAll && query.hasNextPage) ? (
        <footer className="flex justify-center border-t px-5 py-3">
          <Button
            size="sm"
            variant="ghost"
            disabled={query.isFetchingNextPage}
            onClick={() => {
              if (!showAll) setShowAll(true);
              else void query.fetchNextPage();
            }}
          >
            {query.isFetchingNextPage ? <Spinner data-icon="inline-start" /> : null}
            {t("more")}
          </Button>
        </footer>
      ) : null}
    </section>
  );
}

function useDays(entries: ActivityEntry[]): [string, ActivityEntry[]][] {
  const t = useTranslations("overview.activity");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const key = (date: Date) => date.toDateString();
  const today = key(now);
  const yesterday = key(new Date(now.getTime() - 86_400_000));
  const groups = new Map<string, ActivityEntry[]>();
  for (const entry of entries) {
    const date = new Date(entry.occurredAt);
    const label =
      key(date) === today ? t("today") : key(date) === yesterday ? t("yesterday") : format.dateTime(date, { weekday: "long", day: "numeric", month: "long" });
    groups.set(label, [...(groups.get(label) ?? []), entry]);
  }
  return [...groups];
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors",
        on ? "border-primary/40 bg-primary/8 font-medium text-primary" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function ActivityRow({ entry, tab, time, failed }: { entry: ActivityEntry; tab: ActivityTab; time?: React.ReactNode; failed?: string | null }) {
  const t = useTranslations("overview.activity");
  const format = useFormatter();
  const money = useMoneyFormat();
  const [open, setOpen] = useState(false);
  const meta = AREAS[entry.area] ?? AREAS.settings;
  const Icon = meta.icon;

  const verbKey = tab === "TEAM" ? `op.${entry.type}` : `event.${entry.type}`;
  const verb = t.has(verbKey) ? t(verbKey) : t(`fallback.${entry.area}`);
  const target = entry.account ?? entry.subject;
  const actor = entry.actor.name ?? t(tab === "TEAM" ? "someone" : "aStudent");

  return (
    <li className="flex gap-3 rounded-xl px-3 py-2.5 hover:bg-muted/40">
      <Icon className={cn("mt-0.5 size-5 shrink-0", meta.tone)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-relaxed">
          <span className="font-semibold">{actor}</span> {verb}
          {target ? <span className="font-medium text-primary"> {target}</span> : null}
          {entry.amountMinor != null && entry.currency ? <span className="font-medium">{t("amount", { amount: money(entry.amountMinor, entry.currency) })}</span> : null}
          {entry.count > 1 ? <span className="text-muted-foreground">{t("times", { count: entry.count })}</span> : null}
          {failed ? <span className="ms-1.5 rounded-full bg-destructive/10 px-1.5 py-0.5 text-[10px] font-medium text-destructive">{failed}</span> : null}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
          {tab === "TEAM" ? (
            <span
              className={cn(
                "rounded-full border px-2 leading-5",
                entry.support ? "border-warning/40 bg-warning/10 text-warning" : entry.actor.owner ? "border-primary/30 bg-primary/8 text-primary" : "",
              )}
            >
              {entry.support ? t("support") : entry.actor.owner ? t("owner") : t("member")}
            </span>
          ) : null}
          <span>{t(`area.${entry.area}`)}</span>
          {entry.subject && entry.account ? <span>{t("sep")}{entry.subject}</span> : null}
          {entry.context ? <span>{t("sep")}{entry.context}</span> : null}
        </p>
        {entry.changes.length || entry.reason ? (
          <>
            <button type="button" onClick={() => setOpen((value) => !value)} className="mt-1 text-xs font-medium text-primary hover:underline">
              {open ? t("hideChange") : t("showChange")}
            </button>
            {open ? <Changes changes={entry.changes} reason={entry.reason} currency={entry.currency} /> : null}
          </>
        ) : null}
      </div>
      {time ?? (
        <time className="shrink-0 pt-0.5 text-xs text-muted-foreground tabular-nums" dateTime={entry.occurredAt}>
          {format.dateTime(new Date(entry.occurredAt), { hour: "numeric", minute: "2-digit" })}
        </time>
      )}
    </li>
  );
}

function Changes({ changes, reason, currency }: { changes: ActivityChange[]; reason: string | null; currency: string | null }) {
  const t = useTranslations("overview.activity");
  const value = useChangeValue(currency);
  return (
    <div className="mt-2 overflow-hidden rounded-xl border text-xs">
      {changes.length ? (
        <table className="w-full">
          <thead className="bg-muted/40 text-muted-foreground">
            <tr>
              <th className="px-3 py-1.5 text-start font-medium">{t("change.field")}</th>
              <th className="px-3 py-1.5 text-start font-medium">{t("change.before")}</th>
              <th className="px-3 py-1.5 text-start font-medium">{t("change.after")}</th>
            </tr>
          </thead>
          <tbody>
            {changes.map((change, index) => (
              <tr key={index} className="border-t">
                <td className="px-3 py-1.5">{t.has(`field.${change.field}`) ? t(`field.${change.field}`) : change.field}</td>
                <td className="px-3 py-1.5 text-destructive line-through decoration-destructive/40">{value(change.field, change.before)}</td>
                <td className="px-3 py-1.5 font-medium text-success">{value(change.field, change.after)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {reason ? <p className={cn("bg-warning/10 px-3 py-2", changes.length ? "border-t" : "")}>{t("reason", { reason })}</p> : null}
    </div>
  );
}

function useChangeValue(currency: string | null) {
  const t = useTranslations("overview.activity");
  const ta = useTranslations("attendance.state");
  const format = useFormatter();
  const money = useMoneyFormat();
  const { access } = usePlatform();
  const catalog = usePlatformActions(Boolean(access?.isOwner));
  const labels = useMemo(
    () =>
      new Map<string, string>(
        (catalog.data ?? []).flatMap((group) => group.domains.flatMap((domain) => domain.actions.map((item) => [item.action, item.description] as [string, string]))),
      ),
    [catalog.data],
  );

  return (field: string, raw: string | null): string => {
    if (raw == null || raw === "") return "—";
    switch (field) {
      case "attendance":
      case "attendanceMany":
        return ta.has(raw) ? ta(raw) : raw;
      case "weekday":
        return format.dateTime(new Date(Date.UTC(1970, 0, 4 + Number(raw))), { weekday: "long", timeZone: "UTC" });
      case "durationMin":
        return t("minutes", { count: Number(raw) });
      case "room":
        return raw === "online" ? t("online") : raw;
      case "due":
        return currency ? money(Number(raw), currency) : raw;
      case "permission":
        return labels.get(raw) ?? labels.get(raw.toUpperCase().replace(/\./g, "_")) ?? raw;
      case "studentStatus":
        return t.has(`status.${raw}`) ? t(`status.${raw}`) : raw;
      case "discountPercent":
        return format.number(Number(raw) / 100, { style: "percent" });
      case "graceDays":
        return t("days", { count: Number(raw) });
      case "linkAccess":
        return raw === "true" ? t("on") : t("off");
      case "sessionAccess":
        return t.has(`policy.${raw}`) ? t(`policy.${raw}`) : raw;
      case "endsOn":
        return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? format.dateTime(new Date(`${raw}T12:00:00Z`), { dateStyle: "medium", timeZone: "UTC" }) : raw;
      default:
        return raw;
    }
  };
}
