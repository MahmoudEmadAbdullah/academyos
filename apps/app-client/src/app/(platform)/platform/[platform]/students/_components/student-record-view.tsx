"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import {
  IconArrowRight,
  IconBook,
  IconCalendarCheck,
  IconChartBar,
  IconClipboardCheck,
  IconHistory,
  IconUsers,
  type TablerIcon,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { IconBadge } from "@/components/custom/icon-badge";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { type StudentRecord, useStudentRecord } from "../_hooks/use-student-record";
import { JourneyLegend, LessonJourney } from "./record/lesson-journey";
import { StudentSubscriptions } from "../../payments/_components/subscriptions/student-subscriptions";

const STATUS_COLOR = { PRESENT: "bg-success", LATE: "bg-warning", ABSENT: "bg-destructive", EXCUSED: "bg-primary/50" } as const;
const STATE_TONE = { not_started: "muted", in_progress: "warning", submitted: "default", graded: "success", missed: "destructive" } as const;

const percent = (value: number | null) => (value === null ? null : Math.round(value * 100));

function summarize(data: StudentRecord) {
  const { present, late, absent } = data.attendance;
  const sessions = present + late + absent;
  const lessons = data.courses.reduce((sum, row) => ({ done: sum.done + row.completed, total: sum.total + row.total }), { done: 0, total: 0 });
  const homework = data.assessments.filter((row) => row.homework && row.state !== "not_started" && row.state !== "in_progress");
  const graded = data.assessments.filter((row) => row.released && row.maxScore);
  return {
    attended: present + late,
    sessions,
    lessons,
    homework: { submitted: homework.filter((row) => row.state !== "missed").length, due: homework.length },
    graded: graded.length,
  };
}

export function StudentRecordView({ studentId }: { studentId: string }) {
  const t = useTranslations("studentRecord");
  const { subdomain } = usePlatform();
  const record = useStudentRecord(studentId);
  const back = platformHref(subdomain, "/students");

  if (record.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 rounded-3xl" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    );
  }
  if (!record.data) {
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <IconBadge icon={IconUsers} size="lg" />
        <div className="space-y-1">
          <p className="font-medium">{record.error?.message ?? t("loadError")}</p>
        </div>
        <Button variant="outline" size="sm" nativeButton={false} render={<Link href={back} />}>
          {t("back")}
        </Button>
      </div>
    );
  }

  const data = record.data;
  const stats = summarize(data);

  return (
    <div className="space-y-5">
      <Link href={back} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <IconArrowRight className="size-4 ltr:rotate-180" aria-hidden="true" />
        {t("back")}
      </Link>

      <Hero data={data} stats={stats} />

      <StudentSubscriptions student={studentId} name={data.name} />

      <Journeys data={data} />

      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2">
        <Attendance data={data} />
        <Assessments data={data} />
      </div>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <Guardian data={data} />
        <Edits data={data} />
      </div>
    </div>
  );
}

function Hero({ data, stats }: { data: StudentRecord; stats: ReturnType<typeof summarize> }) {
  const t = useTranslations("studentRecord");
  const part = (key: StandingPartKey) => data.standing.parts.find((row) => row.key === key)!;
  const available = data.standing.parts.filter((row) => row.value !== null);
  return (
    <section className="relative overflow-hidden rounded-3xl border bg-card">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_120%_at_100%_0%,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_55%)]"
      />
      <div className="relative grid grid-cols-1 items-center gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 items-center gap-4">
          <UserAvatar name={data.name} tone="brand" size="lg" />
          <div className="min-w-0 space-y-1">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{data.name}</h1>
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
              {data.studentCode && (
                <span>
                  {t("code")}: <LtrText className="font-medium text-foreground">{data.studentCode}</LtrText>
                </span>
              )}
              {data.phone && <LtrText>{data.phone}</LtrText>}
            </p>
          </div>
        </div>
        <StandingRing standing={data.standing} />
      </div>

      <dl className="relative grid grid-cols-1 border-t sm:grid-cols-2 xl:grid-cols-4">
        <Stat part={part("attendance")} icon={IconCalendarCheck} detail={stats.sessions ? t("kpi.attended", { attended: stats.attended, total: stats.sessions }) : null} />
        <Stat part={part("lessons")} icon={IconBook} detail={stats.lessons.total ? t("kpi.lessonsDone", { done: stats.lessons.done, total: stats.lessons.total }) : null} />
        <Stat part={part("homework")} icon={IconClipboardCheck} detail={stats.homework.due ? t("kpi.homeworkDone", { done: stats.homework.submitted, total: stats.homework.due }) : null} />
        <Stat part={part("grades")} icon={IconChartBar} detail={stats.graded ? t("kpi.gradedCount", { count: stats.graded }) : null} />
      </dl>
      <p className="relative border-t bg-muted/40 px-5 py-3 text-xs leading-relaxed text-muted-foreground sm:px-6">
        {data.standing.insufficient
          ? t("standing.needs", {
              min: STANDING_MIN_POINTS,
              points: available.reduce((sum, row) => sum + row.weight, 0),
              parts: available.length ? available.map((row) => t(`standing.parts.${row.key}`)).join(t("standing.and")) : t("standing.nothing"),
            })
          : t("standing.hint")}
      </p>
    </section>
  );
}

type StandingPartKey = StudentRecord["standing"]["parts"][number]["key"];

function Stat({ part, icon, detail }: { part: StudentRecord["standing"]["parts"][number]; icon: TablerIcon; detail: string | null }) {
  const t = useTranslations("studentRecord");
  const value = percent(part.value);
  return (
    <div className="space-y-2.5 p-5 sm:border-e sm:[&:nth-child(2n)]:border-e-0 xl:[&:nth-child(2n)]:border-e xl:last:border-e-0 max-xl:[&:nth-child(n+3)]:border-t max-sm:[&:nth-child(n+2)]:border-t">
      <div className="flex items-center justify-between gap-2">
        <dt className="flex items-center gap-2 text-sm font-medium">
          <IconBadge icon={icon} size="sm" />
          {t(`standing.parts.${part.key}`)}
        </dt>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground tabular-nums">{t("standing.share", { points: part.weight })}</span>
      </div>
      <dd className={cn("text-3xl font-semibold tracking-tight tabular-nums", value === null && "text-muted-foreground/60")}>{value === null ? "—" : `${value}%`}</dd>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        {value !== null && <div className="h-full rounded-full bg-primary" style={{ width: `${value}%` }} />}
      </div>
      <dd className="text-xs font-medium">{detail ?? t("kpi.noData")}</dd>
      <dd className="text-xs leading-relaxed text-muted-foreground">{t(`standing.measure.${part.key}`)}</dd>
    </div>
  );
}

const STANDING_MIN_POINTS = 50;

const band = (score: number) => (score >= 85 ? "top" : score >= 65 ? "good" : score >= 45 ? "fair" : "low");

function StandingRing({ standing }: { standing: StudentRecord["standing"] }) {
  const t = useTranslations("studentRecord.standing");
  const radius = 44;
  const length = 2 * Math.PI * radius;
  const value = standing.score ?? 0;
  return (
    <div className="flex items-center gap-4">
      <div className="relative size-28 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="9" className="stroke-muted" />
          {!standing.insufficient && (
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              strokeWidth="9"
              strokeLinecap="round"
              className="stroke-primary transition-[stroke-dashoffset] duration-700"
              strokeDasharray={length}
              strokeDashoffset={length * (1 - value / 100)}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-semibold tabular-nums">{standing.insufficient ? "—" : standing.score}</span>
          {!standing.insufficient && <span className="text-[11px] text-muted-foreground">{t("outOf")}</span>}
        </div>
      </div>
      <div className="max-w-44 space-y-0.5">
        <p className="font-semibold">{t("title")}</p>
        <p className="text-xs text-muted-foreground">{standing.insufficient ? t("waiting") : t(`band.${band(value)}`)}</p>
      </div>
    </div>
  );
}

function Card({ title, icon, aside, children }: { title: string; icon: TablerIcon; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="h-full min-w-0 space-y-4 rounded-3xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <IconBadge icon={icon} size="sm" />
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Empty({ icon, title, hint }: { icon: TablerIcon; title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-14 text-center">
      <IconBadge icon={icon} size="lg" />
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        <p className="max-w-sm text-sm text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

function CourseTeachers({ people }: { people: StudentRecord["courses"][number]["instructors"] }) {
  const t = useTranslations("studentRecord");
  if (!people.length) return null;
  const [main, ...others] = people;
  return (
    <span
      className="inline-flex max-w-full shrink-0 items-center gap-2 rounded-full border bg-card py-0.5 ps-0.5 pe-3 text-xs shadow-xs"
      title={people.map((person) => person.name).join("، ")}
    >
      <span className="flex -space-x-2 rtl:space-x-reverse">
        {people.slice(0, 3).map((person, index) => (
          <span
            key={index}
            className="grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 text-[11px] font-semibold text-primary ring-2 ring-card"
          >
            {person.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={person.photoUrl} alt="" className="size-full object-cover" />
            ) : (
              person.name.trim().replace(/^(أ|د|م|Dr|Mr|Mrs|Ms)\.\s*/i, "").slice(0, 1)
            )}
          </span>
        ))}
      </span>
      <span className="min-w-0 truncate">
        <span className="text-muted-foreground">{t("journey.teacher")} </span>
        <span className="font-medium">{main.name}</span>
        {others.length > 0 && <span className="text-muted-foreground"> {t("journey.more", { count: others.length })}</span>}
      </span>
    </span>
  );
}

function Journeys({ data }: { data: StudentRecord }) {
  const t = useTranslations("studentRecord");
  return (
    <Card title={t("journey.title")} icon={IconBook} aside={data.courses.length ? <JourneyLegend /> : null}>
      {data.courses.length ? (
        <div className="space-y-3">
          {data.courses.map((course, index) => {
            const ratio = course.total ? Math.round((course.completed / course.total) * 100) : 0;
            return (
              <details key={course.course} open={index === 0} className="rounded-2xl border bg-background/40">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3">
                  <span className="flex min-w-0 basis-full flex-wrap items-center gap-x-3 gap-y-1.5 sm:basis-auto sm:flex-1">
                    <span className="min-w-0 truncate font-medium">{course.title}</span>
                    <CourseTeachers people={course.instructors} />
                  </span>
                  <span className="text-sm tabular-nums text-muted-foreground">{t("courses.progress", { completed: course.completed, total: course.total })}</span>
                  <span className="h-2 min-w-20 flex-1 overflow-hidden rounded-full bg-muted sm:w-28 sm:flex-none" aria-hidden="true">
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${ratio}%` }} />
                  </span>
                  <span className="w-10 text-end text-sm font-semibold tabular-nums">{ratio}%</span>
                </summary>
                <div className="border-t px-2 pt-3 pb-2">
                  {course.lessons.length ? <LessonJourney lessons={course.lessons} /> : <p className="p-4 text-sm text-muted-foreground">{t("journey.noLessons")}</p>}
                </div>
              </details>
            );
          })}
        </div>
      ) : (
        <Empty icon={IconBook} title={t("courses.emptyTitle")} hint={t("courses.empty")} />
      )}
    </Card>
  );
}

function Attendance({ data }: { data: StudentRecord }) {
  const t = useTranslations("studentRecord");
  const tAtt = useTranslations("attendance");
  const format = useFormatter();
  const { present, late, absent, excused, recent } = data.attendance;
  const counts = { PRESENT: present, LATE: late, ABSENT: absent, EXCUSED: excused };
  const total = present + late + absent + excused;
  return (
    <Card title={t("attendance.title")} icon={IconCalendarCheck}>
      {total ? (
        <>
          <div className="flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            {(["PRESENT", "LATE", "EXCUSED", "ABSENT"] as const).map((status) =>
              counts[status] ? <span key={status} className={STATUS_COLOR[status]} style={{ width: `${(counts[status] / total) * 100}%` }} /> : null,
            )}
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {(["PRESENT", "LATE", "ABSENT", "EXCUSED"] as const).map((status) => (
              <div key={status}>
                <p className="text-lg font-semibold tabular-nums">{counts[status]}</p>
                <p className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
                  <span className={cn("size-2 rounded-full", STATUS_COLOR[status])} aria-hidden="true" />
                  {tAtt(`state.${status.toLowerCase()}`)}
                </p>
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">{t("attendance.recent")}</p>
            <ol className="flex flex-wrap gap-1.5">
              {recent.slice(0, 24).map((row) => (
                <li
                  key={row.session}
                  className={cn("h-6 w-3 rounded-full", STATUS_COLOR[row.status])}
                  title={`${row.title} — ${format.dateTime(new Date(row.startsAt), { day: "numeric", month: "short" })} — ${tAtt(`state.${row.status.toLowerCase()}`)}`}
                />
              ))}
            </ol>
          </div>
        </>
      ) : (
        <Empty icon={IconCalendarCheck} title={t("attendance.emptyTitle")} hint={t("attendance.empty")} />
      )}
    </Card>
  );
}

function Assessments({ data }: { data: StudentRecord }) {
  const t = useTranslations("studentRecord");
  return (
    <Card title={t("assessments.title")} icon={IconClipboardCheck}>
      {data.assessments.length ? (
        <ul className="grid grid-cols-1 gap-3">
          {data.assessments.map((row) => {
            const value = row.score !== null && row.maxScore ? Math.round((row.score / row.maxScore) * 100) : null;
            return (
              <li key={row.exam} className="space-y-2 rounded-2xl border p-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0 leading-snug font-medium">{row.title}</span>
                  <Badge variant="muted">{row.homework ? t("assessments.homework") : t("assessments.exam")}</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={STATE_TONE[row.state]}>{t(`assessments.state.${row.state}`)}</Badge>
                  {value !== null && (
                    <span className="text-sm font-semibold tabular-nums">
                      {row.score}/{row.maxScore}
                    </span>
                  )}
                  {value !== null && !row.released && <span className="text-xs text-muted-foreground">{t("assessments.unreleased")}</span>}
                </div>
                {value !== null && (
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className={cn("h-full rounded-full", value >= 50 ? "bg-success" : "bg-destructive")} style={{ width: `${value}%` }} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty icon={IconClipboardCheck} title={t("assessments.emptyTitle")} hint={t("assessments.empty")} />
      )}
    </Card>
  );
}

function Guardian({ data }: { data: StudentRecord }) {
  const t = useTranslations("studentRecord");
  return (
    <Card title={t("guardian.title")} icon={IconUsers}>
      {data.guardian ? (
        <div className="space-y-1 text-sm">
          {data.guardian.name && <p className="font-medium">{data.guardian.name}</p>}
          {data.guardian.phone && (
            <p>
              <LtrText>{data.guardian.phone}</LtrText>
            </p>
          )}
          {data.guardian.email && (
            <p className="truncate">
              <LtrText>{data.guardian.email}</LtrText>
            </p>
          )}
          {data.guardian.optedOut && <Badge variant="muted">{t("guardian.optedOut")}</Badge>}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t("guardian.none")}</p>
      )}
    </Card>
  );
}

function Edits({ data }: { data: StudentRecord }) {
  const t = useTranslations("studentRecord");
  const tAtt = useTranslations("attendance");
  const format = useFormatter();
  if (!data.edits.length) return null;
  return (
    <Card title={t("edits.title")} icon={IconHistory}>
      <ol className="space-y-3 border-s ps-4">
        {data.edits.map((edit, index) => (
          <li key={index} className="relative space-y-0.5 text-sm">
            <span className="absolute -start-[1.3rem] top-1.5 size-2 rounded-full bg-primary" aria-hidden="true" />
            <p>
              {t("edits.line", {
                by: edit.by,
                title: edit.title,
                from: edit.from ? tAtt(`state.${edit.from.toLowerCase()}`) : t("edits.none"),
                to: tAtt(`state.${edit.to.toLowerCase()}`),
              })}
            </p>
            <p className="text-xs text-muted-foreground">
              {format.dateTime(new Date(edit.at), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {edit.reason}
            </p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
