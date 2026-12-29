"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconBrandWhatsapp, IconCash, IconCheck, IconMail, IconSearch, IconUserOff } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Checkbox } from "@academyos/frontend-shared/components/ui/checkbox";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { platformHref } from "@/lib/utils/platform-path";

import { type ReminderResult, type ReminderSkip, type UnpaidRow, useRemindTuition, useTuitionUnpaid } from "../../_hooks/use-tuition-unpaid";
import { type TuitionFlagState, TuitionFlagPill } from "./tuition-flag";

type StateFilter = TuitionFlagState | "ALL";

function recentMonths(): string[] {
  const [year, month] = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit" }).format(new Date()).split("-").map(Number);
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 - index, 15));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

export function UnpaidView() {
  const t = useTranslations("tuition.unpaid");
  const format = useFormatter();
  const money = useMoneyFormat();
  const months = useMemo(() => recentMonths(), []);
  const params = useSearchParams();
  const [month, setMonth] = useState(() => (months.includes(params.get("month") ?? "") ? params.get("month")! : months[0]));
  const [course, setCourse] = useState<{ _id: string; name: string } | null>(null);
  const [group, setGroup] = useState<{ _id: string; name: string } | null>(null);
  const [state, setState] = useState<StateFilter>("ALL");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [report, setReport] = useState<{ sent: number; skipped: Partial<Record<ReminderSkip, number>> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const list = useTuitionUnpaid({ month, course: course?._id ?? null, group: group?._id ?? null });
  const remind = useRemindTuition();
  const data = list.data;
  const currency = data?.currency ?? null;

  const groups = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of data?.rows ?? []) for (const item of row.items) if (item.group) map.set(item.group._id, item.group.name);
    if (group) map.set(group._id, group.name);
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1], "ar"));
  }, [data, group]);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.rows ?? []).filter(
      (row) => (state === "ALL" || row.state === state) && (!term || row.name.toLowerCase().includes(term) || (row.code ?? "").includes(term)),
    );
  }, [data, state, search]);
  const emailable = rows.filter((row) => row.hasEmail);
  const selected = picked.filter((id) => rows.some((row) => row.student === id));
  const allPicked = emailable.length > 0 && emailable.every((row) => selected.includes(row.student));

  const counts = useMemo(() => {
    const out: Record<StateFilter, number> = { ALL: 0, UNPAID: 0, PARTIAL: 0, DECISION: 0 };
    for (const row of data?.rows ?? []) {
      out.ALL += 1;
      out[row.state] += 1;
    }
    return out;
  }, [data]);

  const summarize = (results: ReminderResult[]) => {
    const skipped: Partial<Record<ReminderSkip, number>> = {};
    for (const row of results) if (row.reason) skipped[row.reason] = (skipped[row.reason] ?? 0) + 1;
    setReport({ sent: results.filter((row) => row.status === "sent").length, skipped });
  };

  const emailAll = () => {
    setError(null);
    remind.mutate(
      { students: selected, month, channel: "EMAIL" },
      {
        onSuccess: (result) => {
          summarize(result.results);
          setPicked([]);
        },
        onError: (failure) => setError(failure.message),
      },
    );
  };

  const rate = data && data.summary.expectedMinor > 0 ? data.summary.collectedMinor / data.summary.expectedMinor : null;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end gap-3">
        <div className="me-auto space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <NativeSelect
          value={month}
          onChange={(event) => {
            setMonth(event.target.value);
            setPicked([]);
          }}
          className="h-9 w-auto min-w-40"
          aria-label={t("month")}
        >
          {months.map((value) => (
            <option key={value} value={value}>
              {format.dateTime(new Date(`${value}-15T12:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" })}
            </option>
          ))}
        </NativeSelect>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label={t("kpi.students")} loading={!data}>
          <span className="text-2xl font-bold tabular-nums">{data?.summary.students ?? 0}</span>
        </Tile>
        <Tile label={t("kpi.due")} loading={!data} tone={data?.summary.dueMinor ? "danger" : undefined}>
          <span className="text-2xl font-bold tabular-nums">{money(data?.summary.dueMinor ?? 0, currency)}</span>
        </Tile>
        <Tile label={t("kpi.rate")} loading={!data}>
          <div className="space-y-1.5">
            <span className="text-2xl font-bold tabular-nums">{rate === null ? "—" : format.number(rate, { style: "percent" })}</span>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span className="block h-full rounded-full bg-emerald-500 transition-[width]" style={{ width: `${Math.min(100, (rate ?? 0) * 100)}%` }} />
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">
              {t("kpi.collectedOf", { collected: money(data?.summary.collectedMinor ?? 0, currency), expected: money(data?.summary.expectedMinor ?? 0, currency) })}
            </p>
          </div>
        </Tile>
        <Tile label={t("kpi.decisions")} loading={!data} tone={data?.summary.decisions ? "info" : undefined}>
          <span className="text-2xl font-bold tabular-nums">{data?.summary.decisions ?? 0}</span>
        </Tile>
      </section>

      {data?.courses.length || course ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <CourseChip active={!course} onClick={() => setCourse(null)} label={t("allCourses")} />
          {(data?.courses ?? []).map((row) => (
            <CourseChip
              key={row.course._id}
              active={course?._id === row.course._id}
              onClick={() => setCourse(course?._id === row.course._id ? null : row.course)}
              label={row.course.name}
              meta={`${t("studentsCount", { count: row.students })} · ${money(row.dueMinor, currency)}`}
            />
          ))}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5">
          <div className="relative min-w-0 flex-1 basis-52">
            <IconSearch className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} aria-label={t("search")} className="h-9 ps-9" />
          </div>
          <div className="inline-flex rounded-full border bg-muted/40 p-0.5" role="radiogroup" aria-label={t("stateFilter")}>
            {(["ALL", "UNPAID", "PARTIAL", "DECISION"] as StateFilter[]).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={state === value}
                onClick={() => setState(value)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs whitespace-nowrap transition-colors",
                  state === value ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(`state.${value}`)} <span className="tabular-nums opacity-70">{counts[value]}</span>
              </button>
            ))}
          </div>
          {groups.length ? (
            <NativeSelect
              value={group?._id ?? ""}
              onChange={(event) => {
                const id = event.target.value;
                setGroup(id ? { _id: id, name: groups.find(([key]) => key === id)?.[1] ?? "" } : null);
              }}
              className="h-9 w-auto min-w-36"
              aria-label={t("group")}
            >
              <option value="">{t("allGroups")}</option>
              {groups.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </NativeSelect>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b bg-muted/20 px-3 py-2 text-sm">
          <label className={cn("inline-flex items-center gap-2", !emailable.length && "opacity-50")}>
            <Checkbox
              checked={allPicked}
              disabled={!emailable.length}
              onCheckedChange={(value) => setPicked(value ? emailable.map((row) => row.student) : [])}
              aria-label={t("pickAll")}
            />
            {selected.length ? t("picked", { count: selected.length }) : t("pickAll")}
          </label>
          <span className="me-auto text-xs text-muted-foreground">{t("emailHint")}</span>
          <Button size="sm" onClick={emailAll} disabled={!selected.length || remind.isPending}>
            {remind.isPending ? <Spinner data-icon="inline-start" /> : <IconMail data-icon="inline-start" />}
            {t("emailSelected", { count: selected.length })}
          </Button>
        </div>

        {report ? <ReportBar report={report} onDismiss={() => setReport(null)} /> : null}
        {error ? <p className="border-b px-4 py-2 text-sm text-destructive">{error}</p> : null}

        {list.isPending ? (
          <div className="space-y-2 p-3">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : list.error ? (
          <p className="p-4 text-sm text-destructive">{list.error.message}</p>
        ) : !rows.length ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconCheck className="size-9 text-emerald-600" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-medium">{t(data?.rows.length ? "noMatch" : "allPaid")}</p>
              <p className="max-w-sm text-sm text-muted-foreground">{t(data?.rows.length ? "noMatchHint" : "allPaidHint")}</p>
            </div>
          </div>
        ) : (
          <ul className="divide-y">
            {rows.map((row) => (
              <UnpaidItem
                key={row.student}
                row={row}
                month={month}
                currency={currency}
                checked={selected.includes(row.student)}
                onCheck={(value) => setPicked((ids) => (value ? [...ids, row.student] : ids.filter((id) => id !== row.student)))}
                onReport={summarize}
                onError={setError}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Tile({ label, loading, tone, children }: { label: string; loading: boolean; tone?: "danger" | "info"; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-card p-4",
        tone === "danger" && "border-red-500/25 bg-red-500/[0.04]",
        tone === "info" && "border-primary/20 bg-primary/[0.03]",
      )}
    >
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1">{loading ? <Skeleton className="h-8 w-24" /> : children}</div>
    </div>
  );
}

function CourseChip({ active, onClick, label, meta }: { active: boolean; onClick: () => void; label: string; meta?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-2xl border px-3.5 py-2 text-start transition-colors",
        active ? "border-primary bg-primary/[0.07]" : "bg-card hover:border-primary/40",
      )}
    >
      <span className={cn("block text-sm font-semibold whitespace-nowrap", active && "text-primary")}>{label}</span>
      {meta ? <span className="block text-xs whitespace-nowrap text-muted-foreground tabular-nums">{meta}</span> : null}
    </button>
  );
}

function ReportBar({ report, onDismiss }: { report: { sent: number; skipped: Partial<Record<ReminderSkip, number>> }; onDismiss: () => void }) {
  const t = useTranslations("tuition.unpaid");
  const skipped = Object.entries(report.skipped) as [ReminderSkip, number][];
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-emerald-500/20 bg-emerald-500/[0.05] px-4 py-2.5 text-sm">
      <IconCheck className="size-4 text-emerald-600" aria-hidden="true" />
      <span className="font-medium">{t("report.sent", { count: report.sent })}</span>
      {skipped.map(([reason, count]) => (
        <span key={reason} className="text-muted-foreground">
          {t(`report.skip.${reason}`, { count })}
        </span>
      ))}
      <button type="button" onClick={onDismiss} className="ms-auto text-xs text-muted-foreground hover:text-foreground">
        {t("report.dismiss")}
      </button>
    </div>
  );
}

function UnpaidItem({
  row,
  month,
  currency,
  checked,
  onCheck,
  onReport,
  onError,
}: {
  row: UnpaidRow;
  month: string;
  currency: string | null;
  checked: boolean;
  onCheck: (value: boolean) => void;
  onReport: (results: ReminderResult[]) => void;
  onError: (message: string | null) => void;
}) {
  const t = useTranslations("tuition.unpaid");
  const format = useFormatter();
  const money = useMoneyFormat();
  const { subdomain } = usePlatform();
  const remind = useRemindTuition();
  const ago = (value: string | null) => (value ? format.relativeTime(new Date(value), new Date()) : null);

  const whatsapp = () => {
    onError(null);
    const tab = window.open("", "_blank");
    remind.mutate(
      { students: [row.student], month, channel: "WHATSAPP" },
      {
        onSuccess: (result) => {
          const url = result.results[0]?.whatsappUrl;
          if (url && tab) {
            tab.opener = null;
            tab.location.href = url;
          } else {
            tab?.close();
            onReport(result.results);
          }
        },
        onError: (failure) => {
          tab?.close();
          onError(failure.message);
        },
      },
    );
  };
  const email = () => {
    onError(null);
    remind.mutate({ students: [row.student], month, channel: "EMAIL" }, { onSuccess: (result) => onReport(result.results), onError: (failure) => onError(failure.message) });
  };

  return (
    <li className={cn("flex flex-wrap items-start gap-x-4 gap-y-2 px-3 py-3 sm:flex-nowrap", checked && "bg-primary/[0.03]")}>
      <Checkbox className="mt-1" checked={checked} disabled={!row.hasEmail} onCheckedChange={(value) => onCheck(Boolean(value))} aria-label={t("pick", { name: row.name })} />
      <div className="min-w-0 flex-1 basis-60 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{row.name}</span>
          {row.code ? <span className="text-xs text-muted-foreground tabular-nums" dir="ltr">{row.code}</span> : null}
          <TuitionFlagPill flag={{ state: row.state, dueMinor: row.dueMinor, months: [month] }} currency={currency} student={row.student} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {row.items.map((item) => (
            <span key={item.charge} className="inline-flex items-center gap-1 rounded-lg border bg-muted/30 px-2 py-0.5 text-xs">
              <span className="font-medium">{item.course?.name ?? "—"}</span>
              {item.group ? <span className="text-muted-foreground">· {item.group.name}</span> : null}
              {item.kind === "SESSION" ? <span className="text-muted-foreground">· {t("perSession")}</span> : null}
              <span className={cn("font-semibold tabular-nums", item.decision ? "text-primary" : "text-red-700 dark:text-red-300")}>
                {item.decision ? t("decision") : money(item.remainingMinor, currency)}
              </span>
            </span>
          ))}
        </div>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          {row.guardianName ? (
            <span>{t("guardian", { name: row.guardianName })}</span>
          ) : (
            <span className="inline-flex items-center gap-1">
              <IconUserOff className="size-3.5" aria-hidden="true" />
              {t("noGuardian")}
            </span>
          )}
          {row.guardianName && !row.guardianReachable ? <span className="text-amber-700 dark:text-amber-400">{t("optedOut")}</span> : null}
          {row.lastEmailAt ? <span>{t("lastEmail", { ago: ago(row.lastEmailAt)! })}</span> : null}
          {row.lastWhatsappAt ? <span>{t("lastWhatsapp", { ago: ago(row.lastWhatsappAt)! })}</span> : null}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <div className="text-end">
          <p className="text-lg font-bold text-red-700 tabular-nums dark:text-red-300">{row.dueMinor ? money(row.dueMinor, currency) : "—"}</p>
          {row.arrearsMinor ? <p className="text-xs text-muted-foreground tabular-nums">{t("arrears", { amount: money(row.arrearsMinor, currency) })}</p> : null}
        </div>
        <div className="flex gap-1">
          <Button
            size="icon-sm"
            variant="outline"
            onClick={whatsapp}
            disabled={!row.hasWhatsapp || remind.isPending}
            title={row.hasWhatsapp ? t("whatsapp") : t("noWhatsapp")}
            aria-label={t("whatsapp")}
            className="text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400"
          >
            <IconBrandWhatsapp />
          </Button>
          <Button size="icon-sm" variant="outline" onClick={email} disabled={!row.hasEmail || remind.isPending} title={row.hasEmail ? t("email") : t("noEmail")} aria-label={t("email")}>
            {remind.isPending ? <Spinner /> : <IconMail />}
          </Button>
          <Button size="sm" variant="ghost" nativeButton={false} render={<Link href={`${platformHref(subdomain, "/payments/reception")}?student=${row.student}`} />}>
            <IconCash data-icon="inline-start" />
            {t("collect")}
          </Button>
        </div>
      </div>
    </li>
  );
}
