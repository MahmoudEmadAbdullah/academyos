"use client";

import { pickText } from "@academyos/frontend-shared/lib/utils/localized-text";
import { INSIGHT_ACTION_PATHS, INSIGHT_SCORE_KEYS } from "@/lib/constants/insight-actions.constant";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  IconAlertTriangle,
  IconBrush,
  IconCertificate,
  IconCheck,
  IconChevronLeft,
  IconKey,
  IconListDetails,
  IconPhoto,
  IconReceipt2,
  IconSchool,
  IconTag,
  IconUsers,
  IconUsersGroup,
  type TablerIcon,
  IconTicket,
  IconHeartbeat,
  IconShoppingCartX,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { platformHref } from "@/lib/utils/platform-path";

type Row = Record<string, unknown>;

export type Segment =
  | { type: "text"; text: string }
  | { type: "block"; name: string; data: unknown }
  | { type: "pending"; name: string }
  | { type: "broken"; name: string };

const FENCE = "`".repeat(3);
const OPEN = new RegExp(`${FENCE}([a-zA-Z_-]+)[ \\t]*\\n`, "g");

export function parseAssistantContent(raw: string): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;

  const pushText = (text: string) => {
    if (text.trim()) segments.push({ type: "text", text: text.trim() });
  };

  OPEN.lastIndex = 0;
  for (let match = OPEN.exec(raw); match; match = OPEN.exec(raw)) {
    const name = match[1];
    const start = match.index + match[0].length;
    const end = raw.indexOf(FENCE, start);

    pushText(raw.slice(cursor, match.index));

    if (end === -1) {
      segments.push({ type: "pending", name });
      return segments;
    }

    try {
      segments.push({ type: "block", name, data: JSON.parse(raw.slice(start, end)) });
    } catch {
      segments.push({ type: "broken", name });
    }

    cursor = end + FENCE.length;
    OPEN.lastIndex = cursor;
  }

  pushText(raw.slice(cursor).replace(/`{1,3}[a-zA-Z_-]*$/, ""));
  return segments;
}

const str = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim() : typeof value === "number" ? String(value) : undefined;
const num = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;
const rows = (value: unknown): Row[] =>
  Array.isArray(value) ? value.filter((row): row is Row => !!row && typeof row === "object") : [];
const obj = (value: unknown): Row => (value && typeof value === "object" && !Array.isArray(value) ? (value as Row) : {});

type Tone = "default" | "success" | "warning" | "destructive" | "muted";

const STATUS_TONE: Record<string, Tone> = {
  published: "success",
  draft: "muted",
  active: "success",
  suspended: "destructive",
  paid: "success",
  awaiting_review: "warning",
  pending: "muted",
  rejected: "destructive",
  failed: "destructive",
  expired: "muted",
  refunded: "muted",
  free: "default",
  coupon_live: "success",
  coupon_scheduled: "default",
  coupon_paused: "muted",
  coupon_expired: "muted",
  coupon_exhausted: "warning",
  risk_high: "destructive",
  order_open: "warning",
  order_expired: "muted",
};

type Helpers = {
  t: ReturnType<typeof useTranslations>;
  money: (amount: unknown, currency: unknown) => string | undefined;
  date: (value: unknown) => string | undefined;
  duration: (seconds: unknown) => string | undefined;
  count: (key: string, value: unknown) => string | undefined;
  status: (value: unknown) => { label: string; tone: Tone } | undefined;
  subdomain: string;
};

function useHelpers(): Helpers {
  const t = useTranslations("assistant");
  const format = useFormatter();
  const dates = useDateFormat();
  const { subdomain } = usePlatform();

  return {
    t,
    subdomain,
    money: (amount, currency) => {
      const value = num(amount);
      if (value === undefined) return undefined;
      const code = str(currency);
      try {
        return code ? format.number(value, { style: "currency", currency: code, maximumFractionDigits: 2 }) : format.number(value);
      } catch {
        return `${format.number(value)} ${code ?? ""}`.trim();
      }
    },
    date: (value) => {
      const text = str(value);
      return text && !Number.isNaN(Date.parse(text)) ? dates.long(text) : undefined;
    },
    duration: (seconds) => {
      const value = num(seconds);
      if (!value) return undefined;
      const minutes = Math.round(value / 60);
      return minutes >= 60
        ? t("format.hours", { hours: Math.floor(minutes / 60), minutes: minutes % 60 })
        : t("format.minutes", { minutes: Math.max(minutes, 1) });
    },
    count: (key, value) => {
      const n = num(value);
      return n === undefined ? undefined : t(`format.${key}`, { count: n });
    },
    status: (value) => {
      const key = str(value);
      if (!key) return undefined;
      return { label: t.has(`status.${key}`) ? t(`status.${key}`) : key, tone: STATUS_TONE[key] ?? "muted" };
    },
  };
}

type ListSpec = {
  icon: TablerIcon;
  avatar?: boolean;
  primary: (row: Row) => string | undefined;
  secondary?: (row: Row, h: Helpers) => (string | undefined)[];
  badge?: (row: Row, h: Helpers) => { label: string; tone: Tone } | undefined;
  trailing?: (row: Row, h: Helpers) => string | undefined;
  href?: (row: Row, h: Helpers) => string | undefined;
  mono?: boolean;
};

const LISTS: Record<string, ListSpec> = {
  courses: {
    icon: IconSchool,
    primary: (row) => str(row.title),
    secondary: (row, h) => [
      h.count("lessons", row.lessons),
      num(row.lessons) !== undefined && num(row.readyLessons) !== undefined && row.readyLessons !== row.lessons
        ? h.count("readyLessons", row.readyLessons)
        : undefined,
      h.duration(row.durationSec),
      row.access ? h.status(row.access)?.label : h.t("format.noAccess"),
    ],
    badge: (row, h) => h.status(row.status),
    href: (row, h) => (str(row.id) ? platformHref(h.subdomain, `/courses/${str(row.id)}`) : undefined),
  },
  students: {
    icon: IconUsers,
    avatar: true,
    primary: (row) => str(row.name) ?? str(row.email) ?? str(row.phone),
    secondary: (row, h) => [str(row.email), str(row.phone), h.date(row.joinedAt)],
    badge: (row, h) => h.status(row.status),
  },
  groups: {
    icon: IconUsersGroup,
    primary: (row) => str(row.name),
    secondary: (row, h) => [h.count("members", row.members), h.count("grants", row.grants), h.count("activeCodes", row.activeCodes)],
  },
  "join-codes": {
    icon: IconKey,
    primary: (row) => str(row.code),
    mono: true,
    secondary: (row, h) => [
      num(row.uses) !== undefined && num(row.maxUses) !== undefined
        ? h.t("format.uses", { uses: num(row.uses)!, max: num(row.maxUses)! })
        : undefined,
      h.date(row.expiresAt) && h.t("format.expires", { date: h.date(row.expiresAt)! }),
    ],
    badge: (row, h) =>
      typeof row.active === "boolean"
        ? { label: h.t(row.active ? "status.code_active" : "status.code_inactive"), tone: row.active ? "success" : "muted" }
        : undefined,
  },
  orders: {
    icon: IconReceipt2,
    primary: (row) => str(row.title) ?? str(row.code),
    secondary: (row, h) => [str(row.code), str(row.studentName) ?? str(row.studentEmail), h.date(row.createdAt)],
    badge: (row, h) => h.status(row.status),
    trailing: (row, h) => h.money(row.amount, row.currency),
  },
  offers: {
    icon: IconTag,
    primary: (row) => str(row.title),
    secondary: (row, h) => [
      row.scope === "all"
        ? h.t("format.allCourses")
        : Array.isArray(row.courses)
          ? row.courses.map(str).filter(Boolean).join(" · ") || undefined
          : undefined,
      num(row.durationDays) ? h.count("days", row.durationDays) : h.t("format.forever"),
    ],
    badge: (row, h) => (row.active === false ? { label: h.t("status.offer_hidden"), tone: "muted" } : undefined),
    trailing: (row, h) => h.money(row.price, row.currency),
  },
  coupons: {
    icon: IconTicket,
    primary: (row) => str(row.code),
    mono: true,
    secondary: (row, h) => [
      row.kind === "percent"
        ? h.t("format.percentOff", { value: num(row.value) ?? 0 })
        : h.money(row.value, row.currency) && h.t("format.amountOff", { amount: h.money(row.value, row.currency)! }),
      Array.isArray(row.offers) && row.offers.length ? row.offers.map(str).filter(Boolean).join(" · ") : h.t("format.allOffers"),
      num(row.maxUses) !== undefined
        ? h.t("format.uses", { uses: num(row.uses) ?? 0, max: num(row.maxUses)! })
        : h.count("couponUses", row.uses),
      h.date(row.endsAt) && h.t("format.expires", { date: h.date(row.endsAt)! }),
    ],
    badge: (row, h) => h.status(row.status),
    trailing: (row, h) => (num(row.revenue) ? h.money(row.revenue, row.currency) : undefined),
    href: (_row, h) => platformHref(h.subdomain, "/courses/coupons"),
  },
  "at-risk": {
    icon: IconHeartbeat,
    avatar: true,
    primary: (row) => str(row.name) ?? str(row.email) ?? str(row.phone),
    secondary: (row, h) => [
      Array.isArray(row.reasons)
        ? row.reasons
            .map((reason) => (h.t.has(`status.reason_${str(reason)}`) ? h.t(`status.reason_${str(reason)}`) : str(reason)))
            .filter(Boolean)
            .join(" · ") || undefined
        : undefined,
      h.count("daysInactive", row.daysInactive),
      num(row.daysLeft) !== undefined ? h.count("daysLeft", row.daysLeft) : undefined,
      num(row.progressPercent) !== undefined ? h.t("format.progress", { percent: num(row.progressPercent)! }) : undefined,
      row.remindedAt ? h.t("format.reminded") : undefined,
    ],
    badge: (row, h) => (row.level === "high" ? h.status("risk_high") : undefined),
    href: (_row, h) => platformHref(h.subdomain, "/students/at-risk"),
  },
  "abandoned-checkouts": {
    icon: IconShoppingCartX,
    avatar: true,
    primary: (row) => str(row.name) ?? str(row.email) ?? str(row.phone),
    secondary: (row, h) => [str(row.title), str(row.code), h.date(row.createdAt), row.remindedAt ? h.t("format.reminded") : undefined],
    badge: (row, h) => h.status(row.expired === true ? "order_expired" : "order_open"),
    trailing: (row, h) => h.money(row.amount, row.currency),
    href: (_row, h) => platformHref(h.subdomain, "/payments/recovery"),
  },
  certificates: {
    icon: IconCertificate,
    avatar: true,
    primary: (row) => str(row.studentNameAr) ?? str(row.studentNameEn),
    secondary: (row, h) => [str(row.courseTitle), str(row.code), h.date(row.issuedAt)],
  },
  media: {
    icon: IconPhoto,
    primary: (row) => str(row.title) ?? str(row.file),
    secondary: (row, h) => [
      row.kind ? (h.t.has(`status.kind_${str(row.kind)}`) ? h.t(`status.kind_${str(row.kind)}`) : str(row.kind)) : undefined,
      num(row.sizeMB) !== undefined ? h.t("format.megabytes", { size: num(row.sizeMB)! }) : undefined,
      h.duration(row.durationSec),
    ],
  },
  menus: {
    icon: IconListDetails,
    primary: (row) => str(row.title),
    secondary: (row, h) => [str(row.handle), h.count("links", row.itemsCount)],
  },
  themes: {
    icon: IconBrush,
    primary: (row) => str(row.name),
    secondary: (row, h) => [
      str(row.themeName) !== str(row.name) ? str(row.themeName) : undefined,
      str(row.version),
      str(row.latestVersion) && h.t("format.updateAvailable", { version: str(row.latestVersion)! }),
    ],
    badge: (row, h) => (row.live === true ? { label: h.t("status.live"), tone: "success" } : undefined),
  },
};

function BlockFrame({
  title,
  footer,
  icon: Icon,
  count,
  children,
}: {
  title?: string;
  footer?: string;
  icon?: TablerIcon;
  count?: number;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      {title && (
        <header className="flex items-center gap-2 border-b bg-muted/40 px-3.5 py-2.5">
          {Icon && (
            <Icon className="size-4 shrink-0 text-icon" aria-hidden="true" />
          )}
          <h4 className="min-w-0 flex-1 truncate text-[13px] font-semibold">{title}</h4>
          {count !== undefined && (
            <span className="rounded-full bg-background px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground ring-1 ring-border">
              {count}
            </span>
          )}
        </header>
      )}
      {children}
      {footer && <p className="border-t bg-muted/30 px-3.5 py-2 text-xs text-muted-foreground">{footer}</p>}
    </section>
  );
}

function ListBlock({ spec, data }: { spec: ListSpec; data: Row }) {
  const h = useHelpers();
  const items = rows(data.items);
  if (!items.length) return null;
  const Icon = spec.icon;

  return (
    <BlockFrame title={str(data.title)} footer={str(data.footer)} icon={Icon} count={items.length > 1 ? items.length : undefined}>
      <ul className="divide-y">
        {items.map((row, index) => {
          const primary = spec.primary(row);
          if (!primary) return null;

          const secondary = (spec.secondary?.(row, h) ?? []).filter(Boolean);
          const badge = spec.badge?.(row, h);
          const trailing = spec.trailing?.(row, h);
          const href = spec.href?.(row, h);

          const body = (
            <>
              <span
                className={cn(
                  "grid shrink-0 place-items-center text-sm font-semibold",
                  spec.avatar ? "size-9 rounded-full bg-secondary text-secondary-foreground" : "size-5 text-icon",
                )}
                aria-hidden="true"
              >
                {spec.avatar ? primary.charAt(0).toUpperCase() : <Icon className="size-4.5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn("truncate text-sm font-medium", spec.mono && "font-mono tracking-wider")} dir={spec.mono ? "ltr" : undefined}>
                  {primary}
                </p>
                {secondary.length > 0 && (
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                    {secondary.map((part, i) => (
                      <span key={i} className="max-w-full truncate rounded bg-muted/60 px-1.5 py-px" dir="auto">
                        {part}
                      </span>
                    ))}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {trailing && <span className="text-sm font-semibold tabular-nums">{trailing}</span>}
                {badge && <Badge variant={badge.tone}>{badge.label}</Badge>}
              </div>
              {href && <IconChevronLeft className="size-4 shrink-0 text-muted-foreground/60 ltr:rotate-180" aria-hidden="true" />}
            </>
          );

          return (
            <li key={`${primary}-${index}`}>
              {href ? (
                <Link href={href} className="flex items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-muted/60">
                  {body}
                </Link>
              ) : (
                <div className="flex items-center gap-3 px-3.5 py-2.5">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </BlockFrame>
  );
}

type Stat = { label: string; value: string | undefined; tone?: Tone; hint?: string };

const STAGE_TONES: Record<string, Tone | null> = {
  SETUP: null,
  READY: null,
  FIRST_STUDENTS: null,
  ACTIVE: "success",
  STABLE: "success",
  STALLED: "warning",
  DECLINING: "destructive",
  DORMANT: "warning",
};

const STATS: Record<string, (data: Row, h: Helpers) => Stat[]> = {
  "students-summary": (data, h) => [
    { label: h.t("stats.total"), value: str(data.total) },
    { label: h.t("stats.active"), value: str(data.active), tone: "success" },
    { label: h.t("stats.suspended"), value: str(data.suspended), tone: num(data.suspended) ? "destructive" : undefined },
    { label: h.t("stats.recent"), value: str(data.recent) },
  ],
  "orders-summary": (data, h) => [
    { label: h.t("stats.revenue30d"), value: h.money(data.revenue30d, data.currency), tone: "success" },
    { label: h.t("stats.paidCount"), value: str(data.paidCount) },
    { label: h.t("stats.awaitingReview"), value: str(data.awaitingReview), tone: num(data.awaitingReview) ? "warning" : undefined },
  ],
  "analytics-summary": (data, h) => {
    const changes = (data.changePercent ?? {}) as Row;
    const hint = (key: string) => {
      const percent = num(changes[key]);
      if (percent === undefined || percent === 0) return undefined;
      return h.t(percent > 0 ? "stats.changeUp" : "stats.changeDown", { percent: Math.abs(percent) });
    };
    const tone = (key: string): Tone | undefined => {
      const percent = num(changes[key]);
      return percent === undefined || percent === 0 ? undefined : percent > 0 ? "success" : "destructive";
    };
    return [
      { label: h.t("stats.visits"), value: str(data.visits), hint: hint("visits"), tone: tone("visits") },
      { label: h.t("stats.courseViews"), value: str(data.courseViews) },
      { label: h.t("stats.enrollments"), value: str(data.enrollments), hint: hint("enrollments"), tone: tone("enrollments") },
      { label: h.t("stats.revenue"), value: h.money(data.revenue, data.currency), hint: hint("revenue"), tone: tone("revenue") },
      { label: h.t("stats.newStudents"), value: str(data.newStudents), hint: hint("newStudents"), tone: tone("newStudents") },
      { label: h.t("stats.lessonsCompleted"), value: str(data.lessonsCompleted), hint: hint("lessonsCompleted"), tone: tone("lessonsCompleted") },
      { label: h.t("stats.paidOrders"), value: str(data.paidOrders) },
      { label: h.t("stats.coursesCompleted"), value: str(data.coursesCompleted) },
    ];
  },
  "platform-health": (data, h) => {
    const stage = String(data.stage ?? "").toUpperCase();
    const known = STAGE_TONES[stage] !== undefined;
    return [
      { label: h.t("stats.stage"), value: known ? h.t(`stage.${stage}`) : str(data.stage), tone: STAGE_TONES[stage] ?? undefined },
      { label: h.t("stats.daysInStage"), value: str(data.daysInStage) },
      { label: h.t("stats.enrollments30"), value: str(data.enrollments30) },
      { label: h.t("stats.activeLearners30"), value: str(data.activeLearners30) },
      { label: h.t("stats.coursesPublished"), value: str(data.coursesPublished) },
    ];
  },
  "media-usage": (data, h) => [
    { label: h.t("stats.used"), value: num(data.usedMB) !== undefined ? h.t("format.megabytes", { size: num(data.usedMB)! }) : undefined },
    { label: h.t("stats.quota"), value: num(data.quotaMB) !== undefined ? h.t("format.megabytes", { size: num(data.quotaMB)! }) : undefined },
    { label: h.t("stats.files"), value: str(data.files) },
  ],
};

const TONE_TEXT: Partial<Record<Tone, string>> = {
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
};

const TONE_TILE: Partial<Record<Tone, string>> = {
  success: "border-success/25 bg-success/5",
  warning: "border-warning/30 bg-warning/5",
  destructive: "border-destructive/25 bg-destructive/5",
};

function StatsBlock({ build, data }: { build: (data: Row, h: Helpers) => Stat[]; data: Row }) {
  const h = useHelpers();
  const stats = build(data, h).filter((stat) => stat.value !== undefined);
  if (!stats.length) return null;

  return (
    <BlockFrame title={str(data.title)}>
      <dl className="grid grid-cols-2 gap-2 p-2.5">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={cn(
              "rounded-xl border bg-background px-3 py-2.5",
              stat.tone && TONE_TILE[stat.tone],
              stats.length % 2 === 1 && index === 0 && "col-span-2",
            )}
          >
            <dt className="truncate text-xs text-muted-foreground">{stat.label}</dt>
            <dd className={cn("mt-1 text-xl font-semibold tabular-nums leading-none", stat.tone && TONE_TEXT[stat.tone])}>
              {stat.value}
            </dd>
            {stat.hint && <p className="mt-1.5 truncate text-[11px] text-muted-foreground">{stat.hint}</p>}
          </div>
        ))}
      </dl>
    </BlockFrame>
  );
}

const scoreTone = (score: number): string => (score >= 70 ? "bg-success" : score >= 40 ? "bg-primary" : "bg-warning");

function InsightBlock({ data }: { data: Row }) {
  const h = useHelpers();
  const locale = useLocale();
  const scores = (data.scores ?? {}) as Row;
  const overall = num(scores.overall);
  const recommendations = rows(data.recommendations);
  const text = (value: unknown) => pickText(value, locale);

  return (
    <BlockFrame
      title={str(data.title)}
      footer={data.fresh === false ? h.t("insight.notFresh", { date: h.date(data.createdAt) ?? "" }) : undefined}
    >
      <div className="flex items-center gap-4 border-b px-3.5 py-3">
        <p className="flex shrink-0 items-baseline gap-1">
          <span className="text-3xl font-semibold tabular-nums leading-none">{overall ?? "—"}</span>
          {overall !== undefined && <span className="text-xs text-muted-foreground">/ 100</span>}
        </p>
        <dl className="min-w-0 flex-1 space-y-1.5">
          {INSIGHT_SCORE_KEYS.map((key) => {
            const score = num(scores[key]);
            return (
              <div key={key} className="flex items-center gap-2 text-[11px]">
                <dt className="w-14 shrink-0 truncate text-muted-foreground">{h.t(`insight.score.${key}`)}</dt>
                <dd className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
                  {score !== undefined && (
                    <span
                      className={cn("block h-full rounded-full", scoreTone(score))}
                      style={{ width: `${Math.max(score, 3)}%` }}
                    />
                  )}
                </dd>
                <span className="w-6 shrink-0 text-end tabular-nums">{score ?? "—"}</span>
              </div>
            );
          })}
        </dl>
      </div>

      {text(data.summary) && (
        <p className="border-b px-3.5 py-3 text-[13px] leading-6 text-muted-foreground" dir="auto">
          {text(data.summary)}
        </p>
      )}

      {recommendations.length > 0 && (
        <ol className="divide-y text-[13px]">
          {recommendations.map((item, index) => {
            const path = INSIGHT_ACTION_PATHS[str(item.action) ?? ""];
            return (
              <li key={`${text(item.title)}-${index}`} className="px-3.5 py-2.5">
                {path ? (
                  <Link href={platformHref(h.subdomain, path)} className="font-medium hover:text-primary" dir="auto">
                    {text(item.title)}
                  </Link>
                ) : (
                  <p className="font-medium" dir="auto">{text(item.title)}</p>
                )}
                <p className="mt-0.5 text-xs text-muted-foreground" dir="auto">{text(item.reason)}</p>
              </li>
            );
          })}
        </ol>
      )}

      <Link
        href={platformHref(h.subdomain, "/analytics")}
        className="block border-t px-3.5 py-2.5 text-center text-xs font-medium text-primary hover:bg-secondary/50"
      >
        {h.t("insight.openFull")}
      </Link>
    </BlockFrame>
  );
}

function Facts({ facts }: { facts: [string, string | undefined][] }) {
  const shown = facts.filter(([, value]) => value);
  if (!shown.length) return null;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 px-3.5 py-3 text-sm">
      {shown.map(([label, value]) => (
        <Fragment key={label}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 truncate font-medium">{value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

function CourseBlock({ data }: { data: Row }) {
  const h = useHelpers();
  const status = h.status(data.status);
  const outline = rows(data.outline);
  const href = str(data.id) ? platformHref(h.subdomain, `/courses/${str(data.id)}`) : undefined;

  return (
    <BlockFrame>
      <div className="flex items-start justify-between gap-3 border-b px-3.5 py-2.5">
        <div className="min-w-0">
          {href ? (
            <Link href={href} className="truncate text-sm font-semibold hover:text-primary">{str(data.title)}</Link>
          ) : (
            <p className="truncate text-sm font-semibold">{str(data.title)}</p>
          )}
          {str(data.description) && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{str(data.description)}</p>}
        </div>
        {status && <Badge variant={status.tone}>{status.label}</Badge>}
      </div>
      <Facts
        facts={[
          [h.t("facts.access"), data.access ? h.status(data.access)?.label : h.t("format.noAccess")],
          [h.t("facts.sections"), str(data.sections)],
          [h.t("facts.lessons"), num(data.lessons) !== undefined ? h.t("format.readyOf", { ready: num(data.readyLessons) ?? 0, total: num(data.lessons)! }) : undefined],
          [h.t("facts.certificate"), typeof data.certificate === "boolean" ? h.t(data.certificate ? "format.yes" : "format.no") : undefined],
        ]}
      />
      {outline.length > 0 && (
        <ol className="divide-y border-t text-sm">
          {outline.map((lesson, index) => (
            <li key={`${str(lesson.title)}-${index}`} className="flex items-center gap-2.5 px-3.5 py-1.5">
              <span className="w-5 shrink-0 text-xs tabular-nums text-muted-foreground">{index + 1}</span>
              <span className="min-w-0 flex-1 truncate">{str(lesson.title)}</span>
              {lesson.ready === false && <Badge variant="warning">{h.t("status.lesson_empty")}</Badge>}
            </li>
          ))}
        </ol>
      )}
    </BlockFrame>
  );
}

function OrderBlock({ data }: { data: Row }) {
  const h = useHelpers();
  const status = h.status(data.status);
  const courses = Array.isArray(data.courses) ? data.courses.map(str).filter(Boolean).join(" · ") : undefined;

  return (
    <BlockFrame>
      <div className="flex items-start justify-between gap-3 border-b px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{str(data.title)}</p>
          <p className="mt-0.5 font-mono text-xs text-muted-foreground" dir="ltr">{str(data.code)}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="text-sm font-semibold tabular-nums">{h.money(data.amount, data.currency)}</span>
          {status && <Badge variant={status.tone}>{status.label}</Badge>}
        </div>
      </div>
      <Facts
        facts={[
          [h.t("facts.student"), str(data.studentName) ?? str(data.studentEmail)],
          [h.t("facts.courses"), courses || undefined],
          [h.t("facts.duration"), data.durationDays === null ? h.t("format.forever") : h.count("days", data.durationDays)],
          [h.t("facts.created"), h.date(data.createdAt)],
          [h.t("facts.paid"), h.date(data.paidAt)],
          [h.t("facts.rejection"), str(data.rejectionReason)],
        ]}
      />
    </BlockFrame>
  );
}

const MAX_CONFIRM_DETAILS = 6;

function ConfirmBlock({ data, enabled, onConfirm, onCancel }: { data: Row; enabled: boolean; onConfirm: (message: string) => void; onCancel: () => void }) {
  const t = useTranslations("assistant");
  const message = str(data.confirmMessage);
  const details = rows(data.details)
    .map((row) => ({ label: str(row.label), value: str(row.value) }))
    .filter((row): row is { label: string; value: string } => Boolean(row.label && row.value))
    .slice(0, MAX_CONFIRM_DETAILS);

  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <p className="border-b px-3.5 py-2.5 text-sm font-semibold">{str(data.title) ?? t("confirm.title")}</p>

      <div className="space-y-2.5 px-3.5 py-3">
        {str(data.summary) && <p className="text-[13px] leading-relaxed text-muted-foreground">{str(data.summary)}</p>}
        {details.length > 0 && (
          <dl aria-label={t("confirm.details")} className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
            {details.map((row) => (
              <Fragment key={row.label}>
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="min-w-0 break-words font-medium">{row.value}</dd>
              </Fragment>
            ))}
          </dl>
        )}
        {str(data.warning) && (
          <p className="flex items-start gap-1.5 text-[13px] text-warning">
            <IconAlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            {str(data.warning)}
          </p>
        )}
      </div>

      {enabled && message ? (
        <div className="flex items-center gap-2 border-t px-3.5 py-2.5">
          <Button size="sm" onClick={() => onConfirm(message)}>
            <IconCheck className="size-3.5" />
            {t("confirm.confirm")}
          </Button>
          <Button size="sm" variant="ghost" onClick={onCancel}>
            {t("confirm.cancel")}
          </Button>
        </div>
      ) : (
        <p className="border-t px-3.5 py-2 text-xs text-muted-foreground">{t("confirm.closed")}</p>
      )}
    </section>
  );
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
          <strong key={index} className="font-semibold">{part.slice(2, -2)}</strong>
        ) : part.startsWith("`") && part.endsWith("`") && part.length > 2 ? (
          <code key={index} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]" dir="ltr">{part.slice(1, -1)}</code>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

const BULLET = /^\s*(?:[*\-•]|\d+[.)])\s+/;

function RichText({ text }: { text: string }) {
  const groups: { list: boolean; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const list = BULLET.test(line);
    const last = groups[groups.length - 1];
    if (last && last.list === list && list) last.lines.push(line);
    else groups.push({ list, lines: [line] });
  }

  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {groups.map((group, index) =>
        group.list ? (
          <ul key={index} className="space-y-1 ps-1">
            {group.lines.map((line, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/50" aria-hidden="true" />
                <span className="min-w-0 flex-1" dir="auto"><Inline text={line.replace(BULLET, "")} /></span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={index} dir="auto"><Inline text={group.lines[0].replace(/^#{1,6}\s+/, "")} /></p>
        ),
      )}
    </div>
  );
}

function BlockSkeleton() {
  return (
    <div className="space-y-2 rounded-xl border bg-card p-3.5" aria-hidden="true">
      <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
      <div className="h-3 w-4/5 animate-pulse rounded bg-muted" />
      <div className="h-3 w-3/5 animate-pulse rounded bg-muted" />
    </div>
  );
}

export function AssistantContent({
  text,
  confirmable,
  onConfirm,
  onCancel,
}: {
  text: string;
  confirmable: boolean;
  onConfirm: (message: string) => void;
  onCancel: () => void;
}) {
  const t = useTranslations("assistant");
  const segments = parseAssistantContent(text);

  return (
    <div className="min-w-0 flex-1 space-y-2.5 pt-0.5">
      {segments.map((segment, index) => {
        if (segment.type === "text") return <RichText key={index} text={segment.text} />;
        if (segment.type === "pending") return <BlockSkeleton key={index} />;
        if (segment.type === "broken") {
          return <p key={index} className="text-xs text-muted-foreground">{t("format.broken")}</p>;
        }

        const data = obj(segment.data);
        if (segment.name === "action_confirm") {
          return <ConfirmBlock key={index} data={data} enabled={confirmable} onConfirm={onConfirm} onCancel={onCancel} />;
        }
        if (segment.name === "course") return <CourseBlock key={index} data={data} />;
        if (segment.name === "order") return <OrderBlock key={index} data={data} />;
        if (segment.name === "platform-insight") return <InsightBlock key={index} data={data} />;
        if (LISTS[segment.name]) return <ListBlock key={index} spec={LISTS[segment.name]} data={data} />;
        if (STATS[segment.name]) return <StatsBlock key={index} build={STATS[segment.name]} data={data} />;

        return <p key={index} className="text-xs text-muted-foreground">{t("format.unsupported")}</p>;
      })}
    </div>
  );
}
