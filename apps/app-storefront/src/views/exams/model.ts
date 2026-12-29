import { redirect } from 'next/navigation';
import { type ExamPhase, examPhase, getMyExams } from '@/lib/exams';
import { EXAMS_SLUG, loginHref } from '@/lib/routes';
import type { readStudent } from '@/lib/student-session';
import { getI18n } from '@/lib/i18n/current';

type Student = Awaited<ReturnType<typeof readStudent>>;

export const actionable = (phase: ExamPhase): boolean => phase === 'OPEN' || phase === 'TAKING';

export async function loadExamsView(pending: Promise<Student>) {
  const [student, rows, { m, f }] = await Promise.all([pending, getMyExams(), getI18n()]);
  if (!student) redirect(loginHref(EXAMS_SLUG));
  const exams = rows.map((exam) => ({
    exam,
    phase: examPhase(exam),
  }));
  const percents = exams
    .map(({ exam }) => (exam.result && exam.result.maxScore ? exam.result.score / exam.result.maxScore : null))
    .filter((value): value is number => value !== null);

  return {
    m,
    f,
    exams,
    averagePercent: percents.length ? percents.reduce((sum, value) => sum + value, 0) / percents.length : null,
    now: exams.filter((row) => actionable(row.phase)),
    upcoming: exams
      .filter((row) => row.phase === 'UPCOMING')
      .sort((a, b) => (a.exam.opensAt ?? '9999').localeCompare(b.exam.opensAt ?? '9999')),
    past: exams.filter((row) => !actionable(row.phase) && row.phase !== 'UPCOMING'),
  };
}

export type ExamsViewProps = Awaited<ReturnType<typeof loadExamsView>>;
export type ExamRow = ExamsViewProps['exams'][number];
