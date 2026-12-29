import { redirect } from 'next/navigation';
import { getGuardianChild, getGuardianHome, getGuardianReport, getGuardianReports } from '@/lib/guardian';
import { GuardianSessionExpired, hasGuardianSession } from '@/lib/guardian-session';
import { GUARDIAN_SLUG, type GuardianChild, type GuardianHome, type GuardianReport, type GuardianReports } from '@/lib/guardian-types';
import { getI18n } from '@/lib/i18n/current';
import { getPage } from '@/lib/page-data';

const TZ = 'Africa/Cairo';

export async function loadGuardianView(query: { child?: string; report?: string }) {
  const { m, f, locale } = await getI18n();
  const base = { m, f };
  if ((await getPage('/')).platform.guardians === false) return { ...base, state: 'disabled' as const };
  if (!(await hasGuardianSession())) return { ...base, state: 'login' as const };

  const here = query.child
    ? `${GUARDIAN_SLUG}?child=${encodeURIComponent(query.child)}`
    : query.report
      ? `${GUARDIAN_SLUG}?report=${encodeURIComponent(query.report)}`
      : GUARDIAN_SLUG;
  let home: GuardianHome;
  let child: GuardianChild | null = null;
  let reports: GuardianReports = { reports: [], emailMuted: false };
  let report: GuardianReport | null = null;
  let expired = false;
  try {
    [home, reports] = await Promise.all([getGuardianHome(), getGuardianReports()]);
    if (query.child) child = await getGuardianChild(query.child.slice(0, 40));
    else if (query.report) report = await getGuardianReport(query.report.slice(0, 40));
  } catch (error) {
    if (!(error instanceof GuardianSessionExpired)) throw error;
    expired = true;
    home = { email: '', children: [], pending: 0 };
  }
  if (expired) redirect(`${GUARDIAN_SLUG}/refresh?next=${encodeURIComponent(here)}`);

  const tag = locale === 'en' ? 'en-GB' : 'ar-EG';
  const time = new Intl.DateTimeFormat(tag, { hour: 'numeric', minute: '2-digit', timeZone: TZ });
  const day = new Intl.DateTimeFormat(tag, { weekday: 'short', day: 'numeric', month: 'short', timeZone: TZ });
  const longDay = new Intl.DateTimeFormat(tag, { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
  const dayLabel = (value: string) => longDay.format(new Date(`${value}T12:00:00+02:00`));

  if (query.report) {
    if (!report) return { ...base, state: 'missing' as const, home };
    return {
      ...base,
      state: 'report' as const,
      home,
      report: {
        ...report,
        dayLabel: dayLabel(report.day),
        children: report.children.map((row) => ({
          ...row,
          attendance: row.attendance.map((item) => ({ ...item, time: `${day.format(new Date(item.startsAt))} ${time.format(new Date(item.startsAt))}` })),
          due: row.due.map((item) => ({ ...item, when: item.closesAt ? `${day.format(new Date(item.closesAt))} ${time.format(new Date(item.closesAt))}` : '' })),
          updates: row.updates.map((item) => ({ ...item, when: item.date ? day.format(new Date(item.date)) : '' })),
        })),
      },
    };
  }
  if (!query.child) {
    return {
      ...base,
      state: 'home' as const,
      home,
      reports: { emailMuted: reports.emailMuted, rows: reports.reports.map((row) => ({ ...row, dayLabel: dayLabel(row.day) })) },
    };
  }
  if (!child) return { ...base, state: 'missing' as const, home };

  const { present, late, absent } = child.attendance;
  const sessions = present + late + absent;
  const lessonsTotal = child.courses.reduce((sum, course) => sum + course.total, 0);
  const lessonsDone = child.courses.reduce((sum, course) => sum + course.completed, 0);
  const released = child.assessments.filter((row) => row.state === 'result' && row.score !== null && row.maxScore);
  const attendanceRate = sessions ? Math.round(((present + late) / sessions) * 100) : null;
  const lessonsRate = lessonsTotal ? Math.round((lessonsDone / lessonsTotal) * 100) : null;
  const gradesRate = released.length ? Math.round(released.reduce((sum, row) => sum + row.score! / row.maxScore!, 0) / released.length * 100) : null;
  return {
    ...base,
    state: 'child' as const,
    home,
    child: {
      ...child,
      today: child.today.map((row) => ({ ...row, time: time.format(new Date(row.startsAt)) })),
      attendanceRate,
      glance: [
        { key: 'attendance' as const, percent: attendanceRate, level: level(attendanceRate), text: sessions ? m.guardian.glance.attendanceText(present + late, sessions) : null },
        { key: 'lessons' as const, percent: lessonsRate, level: level(lessonsRate), text: lessonsTotal ? m.guardian.glance.lessonsText(lessonsDone, lessonsTotal) : null },
        { key: 'grades' as const, percent: gradesRate, level: level(gradesRate), text: released.length ? m.guardian.glance.gradesText(released.length) : null },
      ],
      attendanceRecent: child.attendance.recent.map((row) => ({ ...row, day: day.format(new Date(row.startsAt)) })),
      courses: child.courses.map((course) => ({
        ...course,
        percent: course.total ? Math.round((course.completed / course.total) * 100) : 0,
        lessons: course.lessons.map((lesson) => ({ ...lesson, watched: lesson.coverage === null ? null : Math.round(lesson.coverage * 100) })),
      })),
      assessments: child.assessments.map((row) => ({
        ...row,
        percent: row.score !== null && row.maxScore ? Math.round((row.score / row.maxScore) * 100) : null,
        due: row.closesAt ? day.format(new Date(row.closesAt)) : null,
      })),
    },
  };
}

function level(percent: number | null): 'good' | 'ok' | 'watch' | null {
  if (percent === null) return null;
  return percent >= 85 ? 'good' : percent >= 65 ? 'ok' : 'watch';
}

export type GuardianViewProps = Awaited<ReturnType<typeof loadGuardianView>>;
