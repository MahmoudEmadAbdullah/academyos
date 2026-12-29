"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  IconBook,
  IconCalendarTime,
  IconCash,
  IconChartBar,
  IconClipboardCheck,
  IconListCheck,
  IconPlus,
  IconShieldLock,
  IconUserPlus,
  type TablerIcon,
} from "@easy-edu/icons";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useNavCounts } from "@/hooks/platforms/use-nav-alerts";
import type { PlatformAction } from "@/lib/types/platforms";
import { cn } from "@academyos/frontend-shared/lib/utils";
import { platformHref } from "@/lib/utils/platform-path";

import { CreateCourseDialog } from "../courses/_components/_custom/create-course-dialog";
import { useTeamRoles } from "../settings/_hooks/use-team";
import { InviteDialog } from "../settings/_components/team/invite-dialog";
import { AddStudentDialog } from "../students/_components/add-student-dialog";

type Shortcut = { key: string; icon: TablerIcon; href: string; action: PlatformAction; count?: "paymentsReview" | "cashCloses" };

const SCOPED_LINKS: Shortcut[] = [
  { key: "myCourses", icon: IconBook, href: "/courses", action: "PLATFORM_COURSES_READ" },
  { key: "grading", icon: IconClipboardCheck, href: "/exams", action: "PLATFORM_EXAMS_READ" },
  { key: "attendance", icon: IconListCheck, href: "/students/attendance", action: "PLATFORM_ATTENDANCE_READ" },
  { key: "schedule", icon: IconCalendarTime, href: "/courses/schedule", action: "PLATFORM_SCHEDULE_READ" },
];

const LINKS: Shortcut[] = [
  { key: "reception", icon: IconCash, href: "/payments/reception", action: "PLATFORM_TUITION_COLLECT" },
  { key: "attendance", icon: IconListCheck, href: "/students/attendance", action: "PLATFORM_ATTENDANCE_READ" },
  { key: "schedule", icon: IconCalendarTime, href: "/courses/schedule", action: "PLATFORM_SCHEDULE_READ" },
  { key: "review", icon: IconClipboardCheck, href: "/payments/review", action: "PLATFORM_PAYMENTS_READ", count: "paymentsReview" },
  { key: "report", icon: IconChartBar, href: "/payments/report", action: "PLATFORM_TUITION_MANAGE" },
];

export function QuickActions({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("overview.quick");
  const { can: allowed, subdomain, scoped } = usePlatform();
  const counts = useNavCounts();
  const can = (action: Parameters<typeof allowed>[0]) => (scoped && action.endsWith("_WRITE") ? false : allowed(action));
  const canInvite = can("PLATFORM_MEMBERS_WRITE");
  const roles = useTeamRoles(canInvite);
  const [inviting, setInviting] = useState(false);

  const links = (scoped ? SCOPED_LINKS : LINKS).filter((link) => can(link.action));
  const adds = [can("PLATFORM_STUDENTS_WRITE"), can("PLATFORM_COURSES_WRITE"), canInvite].filter(Boolean).length;
  if (!links.length && !adds) return null;

  return (
    <section className="rounded-2xl border bg-card p-5">
      <header className="mb-4 space-y-0.5">
        <h2 className="text-base font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <div className={compact ? "grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-2" : "grid grid-cols-2 gap-2.5 sm:grid-cols-4"}>
        {can("PLATFORM_STUDENTS_WRITE") ? (
          <AddStudentDialog trigger={(open) => <Tile add icon={IconUserPlus} label={t("addStudent")} hint={t("addStudentHint")} onClick={open} />} />
        ) : null}
        {can("PLATFORM_COURSES_WRITE") ? (
          <CreateCourseDialog trigger={(open) => <Tile add icon={IconBook} label={t("addCourse")} hint={t("addCourseHint")} onClick={open} />} />
        ) : null}
        {canInvite ? <Tile add icon={IconShieldLock} label={t("addMember")} hint={t("addMemberHint")} onClick={() => setInviting(true)} /> : null}

        {links.map((link) => {
          const count = link.count ? (counts.data?.[link.count] ?? 0) : 0;
          return (
            <Tile
              key={link.key}
              icon={link.icon}
              label={t(`${link.key}`)}
              hint={t(`${link.key}Hint`)}
              href={platformHref(subdomain, link.href)}
              count={count}
            />
          );
        })}
      </div>

      {canInvite ? <InviteDialog open={inviting} roles={roles.data?.roles ?? []} onClose={() => setInviting(false)} /> : null}
    </section>
  );
}

function Tile({
  icon: Icon,
  label,
  hint,
  href,
  onClick,
  add,
  count = 0,
}: {
  icon: TablerIcon;
  label: string;
  hint: string;
  href?: string;
  onClick?: () => void;
  add?: boolean;
  count?: number;
}) {
  const className = cn(
    "group relative flex min-h-[5.5rem] w-full flex-col items-start justify-between gap-2 rounded-xl border p-3.5 text-start outline-none transition-colors",
    "focus-visible:ring-3 focus-visible:ring-ring/50",
    add ? "border-primary/20 bg-primary/[0.05] hover:border-primary/45 hover:bg-primary/[0.09]" : "bg-background/60 hover:border-primary/35 hover:bg-primary/[0.04]",
  );
  const body = (
    <>
      <span className="flex w-full items-center justify-between gap-2">
        <Icon className="size-5 text-primary" aria-hidden="true" />
        {add ? (
          <IconPlus className="size-3.5 text-primary/70 transition-transform group-hover:rotate-90" aria-hidden="true" />
        ) : count > 0 ? (
          <span className="min-w-5 rounded-full bg-destructive px-1.5 text-center text-[11px] font-semibold leading-5 text-white tabular-nums">{count > 99 ? "99+" : count}</span>
        ) : null}
      </span>
      <span className="min-w-0 space-y-0.5">
        <span className="block truncate text-sm font-medium">{label}</span>
        <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{hint}</span>
      </span>
    </>
  );
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {body}
    </button>
  );
}
