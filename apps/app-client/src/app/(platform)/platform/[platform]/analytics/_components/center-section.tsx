"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  IconAlertTriangle,
  IconCalendarCheck,
  IconCash,
  IconClipboardCheck,
  IconClock,
  IconListCheck,
  IconUserHeart,
  IconUserPlus,
  type TablerIcon,
} from "@easy-edu/icons";
import { useFormatter, useTranslations } from "next-intl";

import { ChangeBadge } from "@/components/common/analytics/change-badge";
import { Sparkline } from "@/components/common/analytics/daily-chart";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useFetch } from "@/hooks/core/use-fetch";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { cn } from "@academyos/frontend-shared/lib/utils";
import { platformHref } from "@/lib/utils/platform-path";

import type { AnalyticsPeriod } from "../_hooks/use-platform-analytics";
import { changeOf } from "./metrics";

const CENTER_ANALYTICS = `
  query CenterAnalytics($period: AnalyticsPeriod!) {
    centerAnalytics(period: $period) {
      data {
        attendance { rate previousRate present late absent excused missing days { day rate marked } weakGroups { group name rate absent marked } }
        sessions { held previousHeld cancelled minutes previousMinutes online }
        fees { from collectedMinor previousMinor change rate expectedMinor arrearsMinor arrearsStudents discountMinor discounts currency }
        students { total active suspended joined joinedStaff joinedSelf previousJoined atRisk atRiskHigh }
        learning { exams homework homeworkSubmitted examsSubmitted average pending readyUnreleased }
        guardians { linked students coverage pending reports opened openRate }
      }
    }
  }
`;

type CenterAnalytics = {
  attendance: {
    rate: number | null;
    previousRate: number | null;
    present: number;
    late: number;
    absent: number;
    excused: number;
    missing: number;
    days: { day: string; rate: number | null; marked: number }[];
    weakGroups: { group: string; name: string; rate: number; absent: number; marked: number }[];
  } | null;
  sessions: { held: number; previousHeld: number; cancelled: number; minutes: number; previousMinutes: number; online: number } | null;
  fees: {
    from: string;
    collectedMinor: number;
    previousMinor: number;
    change: number | null;
    rate: number | null;
    expectedMinor: number;
    arrearsMinor: number;
    arrearsStudents: number;
    discountMinor: number;
    discounts: number;
    currency: string | null;
  } | null;
  students: {
    total: number;
    active: number;
    suspended: number;
    joined: number;
    joinedStaff: number;
    joinedSelf: number;
    previousJoined: number;
    atRisk: number;
    atRiskHigh: number;
  } | null;
  learning: {
    exams: number;
    homework: number;
    homeworkSubmitted: number;
    examsSubmitted: number;
    average: number | null;
    pending: number;
    readyUnreleased: number;
  } | null;
  guardians: { linked: number; students: number; coverage: number | null; pending: number; reports: number; opened: number; openRate: number | null } | null;
};

function useCenterAnalytics(period: AnalyticsPeriod) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["center-analytics", subdomain, period],
    placeholderData: (previous) => previous,
    staleTime: 60_000,
    queryFn: () =>
      fetchQuery<{ centerAnalytics: { data: CenterAnalytics } }>({ query: CENTER_ANALYTICS, variables: { period } }).then((data) => data.centerAnalytics.data),
  });
}

export function CenterSection({ period }: { period: AnalyticsPeriod }) {
  const t = useTranslations("analytics.center");
  const format = useFormatter();
  const money = useMoneyFormat();
  const { subdomain } = usePlatform();
  const query = useCenterAnalytics(period);
  const data = query.data;

  if (query.isError) return null;
  if (query.isPending) return <Skeleton className="h-64 rounded-2xl" />;
  if (!data) return null;
  const { attendance, sessions, fees, students, learning, guardians } = data;
  const quiet =
    (!attendance || !attendance.days.some((day) => day.marked)) &&
    (!sessions || (!sessions.held && !sessions.previousHeld && !sessions.cancelled)) &&
    (!fees || (!fees.collectedMinor && !fees.previousMinor && !fees.expectedMinor)) &&
    !guardians?.linked;
  if (quiet) return null;

  const percent = (value: number | null) => (value == null ? "—" : format.number(value, { style: "percent", maximumFractionDigits: 0 }));
  const amount = (minor: number) => (fees?.currency ? money(minor, fees.currency) : format.number(minor / 100));
  const hours = (minutes: number) => format.number(minutes / 60, { maximumFractionDigits: 1 });

  return (
    <section className="space-y-3">
      <header className="px-1">
        <h2 className="text-base font-semibold">{t("title")}</h2>
        <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {attendance ? (
          <Stat
            icon={IconListCheck}
            label={t("attendance")}
            value={percent(attendance.rate)}
            change={attendance.rate != null && attendance.previousRate != null ? Math.round((attendance.rate - attendance.previousRate) * 100) : null}
            hasValue={attendance.rate != null}
            sub={t("attendanceSub", { present: attendance.present + attendance.late, absent: attendance.absent, excused: attendance.excused })}
            spark={attendance.days.map((day) => Math.round((day.rate ?? 0) * 100))}
          />
        ) : null}
        {sessions ? (
          <>
            <Stat
              icon={IconCalendarCheck}
              label={t("held")}
              value={format.number(sessions.held)}
              change={changeOf(sessions.held, sessions.previousHeld)}
              hasValue={sessions.held > 0}
              sub={t("heldSub", { cancelled: sessions.cancelled, online: sessions.online })}
            />
            <Stat
              icon={IconClock}
              label={t("hours")}
              value={t("hoursValue", { hours: hours(sessions.minutes) })}
              change={changeOf(sessions.minutes, sessions.previousMinutes)}
              hasValue={sessions.minutes > 0}
              sub={t("previous", { value: t("hoursValue", { hours: hours(sessions.previousMinutes) }) })}
            />
          </>
        ) : null}
        {fees ? (
          <Stat
            icon={IconCash}
            label={t("collected")}
            value={amount(fees.collectedMinor)}
            change={fees.change == null ? null : Math.round(fees.change * 100)}
            hasValue={fees.collectedMinor > 0}
            sub={fees.rate == null ? t("noDue") : t("collectedSub", { rate: percent(fees.rate) })}
            meter={fees.rate}
          />
        ) : null}
      </div>

      {students || learning || guardians ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {students ? (
            <>
              <Stat
                icon={IconUserPlus}
                label={t("joined")}
                value={format.number(students.joined)}
                change={changeOf(students.joined, students.previousJoined)}
                hasValue={students.joined > 0}
                sub={
                  students.joinedStaff + students.joinedSelf
                    ? t("joinedSource", { staff: students.joinedStaff, self: students.joinedSelf })
                    : t("joinedSub", { active: students.active, suspended: students.suspended })
                }
                href={platformHref(subdomain, "/students")}
              />
              <Stat
                icon={IconAlertTriangle}
                label={t("atRisk")}
                value={format.number(students.atRisk)}
                change={null}
                hasValue={false}
                sub={students.atRisk ? t("atRiskSub", { high: students.atRiskHigh }) : t("atRiskNone")}
                meter={students.active ? students.atRisk / students.active : null}
                tone={students.atRiskHigh ? "bg-destructive" : "bg-warning"}
                href={platformHref(subdomain, "/students/at-risk")}
              />
            </>
          ) : null}
          {learning ? (
            <Stat
              icon={IconClipboardCheck}
              label={t("homework")}
              value={format.number(learning.homeworkSubmitted)}
              change={null}
              hasValue={false}
              sub={
                learning.homework || learning.exams
                  ? t("homeworkSub", { homework: learning.homework, average: percent(learning.average), pending: learning.pending })
                  : t("homeworkNone")
              }
              meter={learning.average}
              href={platformHref(subdomain, "/analytics?tab=learning")}
            />
          ) : null}
          {guardians ? (
            <Stat
              icon={IconUserHeart}
              label={t("guardians")}
              value={percent(guardians.coverage)}
              change={null}
              hasValue={false}
              sub={t("guardiansSub", { linked: guardians.linked, open: percent(guardians.openRate) })}
              meter={guardians.coverage}
              href={platformHref(subdomain, "/students/guardians")}
            />
          ) : null}
        </div>
      ) : null}

      {attendance || fees ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {attendance ? (
            <section className="rounded-2xl border bg-card p-5">
              <header className="mb-3 flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold">{t("weakTitle")}</h3>
                <Link href={platformHref(subdomain, "/students/attendance-sheets")} className="text-xs font-medium text-primary hover:underline">
                  {t("sheets")}
                </Link>
              </header>
              {attendance.weakGroups.length ? (
                <ul className="space-y-3">
                  {attendance.weakGroups.map((group) => (
                    <li key={group.group} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="truncate font-medium">{group.name}</span>
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                          {t("weakRow", { rate: percent(group.rate), absent: group.absent })}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn("h-full rounded-full", group.rate < 0.7 ? "bg-destructive" : group.rate < 0.85 ? "bg-warning" : "bg-success")}
                          style={{ width: `${Math.max(2, group.rate * 100)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-4 text-center text-sm text-muted-foreground">{t("weakNone")}</p>
              )}
              {attendance.missing ? (
                <Link
                  href={platformHref(subdomain, "/students/attendance")}
                  className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-xs hover:bg-warning/15"
                >
                  <span>{t("missing", { count: attendance.missing })}</span>
                  <span className="font-semibold text-warning">{t("record")}</span>
                </Link>
              ) : null}
            </section>
          ) : null}

          {fees ? (
            <section className="rounded-2xl border bg-card p-5">
              <header className="mb-3 flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold">{t("feesTitle")}</h3>
                <Link href={platformHref(subdomain, "/payments/report")} className="text-xs font-medium text-primary hover:underline">
                  {t("report")}
                </Link>
              </header>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                <Fact label={t("expected")} value={amount(fees.expectedMinor)} />
                <Fact label={t("collectedLabel")} value={amount(fees.collectedMinor)} />
                <Fact label={t("arrears")} value={amount(fees.arrearsMinor)} note={t("arrearsNote", { count: fees.arrearsStudents })} tone={fees.arrearsMinor ? "text-destructive" : undefined} />
                <Fact label={t("discounts")} value={amount(fees.discountMinor)} note={t("discountsNote", { count: fees.discounts })} />
              </dl>
              {fees.from > (data.attendance?.days[0]?.day ?? fees.from) ? (
                <p className="mt-3 text-xs text-muted-foreground">{t("capped", { from: format.dateTime(new Date(`${fees.from}T12:00:00Z`), { day: "numeric", month: "long" }) })}</p>
              ) : null}
            </section>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  change,
  hasValue,
  sub,
  spark,
  meter,
  tone = "bg-primary",
  href,
}: {
  icon: TablerIcon;
  label: string;
  value: string;
  change: number | null;
  hasValue: boolean;
  sub: string;
  spark?: number[];
  meter?: number | null;
  tone?: string;
  href?: string;
}) {
  const body = (
    <>
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="size-6" />
        <span className="truncate">{label}</span>
      </span>
      <span className="mt-2 flex items-baseline justify-between gap-2">
        <span className="truncate text-2xl font-semibold leading-[1.5]">{value}</span>
        <ChangeBadge change={change} hasValue={hasValue} className="shrink-0" />
      </span>
      <span className="mt-3 block">
        {spark ? (
          <Sparkline values={spark} active={false} />
        ) : (
          <span className="flex h-9 items-end">
            {meter != null ? (
              <span className="block h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <span className={cn("block h-full rounded-full", tone)} style={{ width: `${Math.max(2, Math.min(1, meter) * 100)}%` }} />
              </span>
            ) : null}
          </span>
        )}
      </span>
      <span className="mt-2 block truncate text-xs text-muted-foreground">{sub}</span>
    </>
  );
  return href ? (
    <Link href={href} className="rounded-2xl border bg-card p-4 transition-colors hover:border-primary/30 hover:bg-secondary/40">
      {body}
    </Link>
  ) : (
    <div className="rounded-2xl border bg-card p-4">{body}</div>
  );
}

function Fact({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("mt-0.5 truncate text-lg font-semibold", tone)}>{value}</dd>
      {note ? <dd className="truncate text-xs text-muted-foreground">{note}</dd> : null}
    </div>
  );
}
