import { notFound, redirect } from 'next/navigation';
import { examPhase, getStoreExam } from '@/lib/exams';
import { examHref, loginHref } from '@/lib/routes';
import type { readStudent } from '@/lib/student-session';
import { getI18n } from '@/lib/i18n/current';
import { intlTag } from '@/lib/i18n/config';

type Student = Awaited<ReturnType<typeof readStudent>>;

export async function loadExamView(id: string, pending: Promise<Student>, query: { e?: string }) {
  const [student, exam, { m, f, locale }] = await Promise.all([pending, getStoreExam(id), getI18n()]);
  if (!student) redirect(loginHref(examHref(id)));
  if (!exam) notFound();

  return {
    m,
    f,
    exam,
    phase: examPhase(exam),
    error: query.e,
    percent: exam.result?.maxScore
      ? (exam.result.score / exam.result.maxScore).toLocaleString(intlTag(locale), {
          style: 'percent',
          maximumFractionDigits: 0,
        })
      : '—',
  };
}

export type ExamViewProps = Awaited<ReturnType<typeof loadExamView>>;
