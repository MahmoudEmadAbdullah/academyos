import { redirect } from 'next/navigation';
import { getMyPractice } from '@/lib/practice';
import { PRACTICE_SLUG, loginHref } from '@/lib/routes';
import type { readStudent } from '@/lib/student-session';
import { getI18n } from '@/lib/i18n/current';
import { intlTag } from '@/lib/i18n/config';

type Student = Awaited<ReturnType<typeof readStudent>>;

export async function loadPracticeView(pending: Promise<Student>, query: { e?: string }) {
  const [student, practice, { m, f, locale }] = await Promise.all([pending, getMyPractice(), getI18n()]);
  if (!student) redirect(loginHref(PRACTICE_SLUG));
  const weekday = new Intl.DateTimeFormat(intlTag(locale), { weekday: 'narrow', timeZone: 'UTC' });
  const state = !practice
    ? ('error' as const)
    : !practice.available && !practice.today
      ? ('none' as const)
      : ('ready' as const);

  return {
    m,
    f,
    dayLetter: (day: string): string => weekday.format(new Date(`${day}T00:00:00Z`)),
    practice,
    state,
    error: query.e,
    streakLine: !practice
      ? ''
      : practice.streak.current > 0
        ? m.practice.streak(practice.streak.current, practice.streak.best)
        : m.practice.streakPitch,
    accuracy: practice?.totals.answered
      ? m.common.percent(Math.round((practice.totals.correct / practice.totals.answered) * 100))
      : '—',
  };
}

export type PracticeViewProps = Awaited<ReturnType<typeof loadPracticeView>>;
