import { notFound, redirect } from 'next/navigation';
import { buildOutline } from '@/app/courses/course-outline';
import { getCourseAccess, getCourseProgress, getLessonContent, getStoreCourse } from '@/lib/courses';
import { lessonHref, loginHref, phoneHref } from '@/lib/routes';
import type { readStudent } from '@/lib/student-session';
import { getI18n } from '@/lib/i18n/current';
import { examHref } from '@/lib/routes';
import { examPhase, getMyExams } from '@/lib/exams';

type Student = Awaited<ReturnType<typeof readStudent>>;

export async function loadLessonView(
  slug: string,
  lessonId: string,
  student: Student,
  query: { e?: string; joined?: string },
) {
  const here = lessonHref(slug, lessonId);
  if (!student) redirect(loginHref(here));
  if (!student.phone) redirect(phoneHref(here));

  const [content, course, progress, access, { m, f }, exams] = await Promise.all([
    getLessonContent(slug, lessonId),
    getStoreCourse(slug),
    getCourseProgress(slug, true),
    getCourseAccess(slug, true),
    getI18n(),
    getMyExams(slug).catch(() => []),
  ]);
  if (!content || !course) notFound();

  const doneIds = new Set((progress?.lessons ?? []).filter((row) => row.completedAt).map((row) => row.lesson));
  const { tree, flat } = buildOutline(course.sections, course.lessons);
  const index = flat.findIndex((row) => row._id === lessonId);

  const shared = {
    m,
    f,
    here,
    courseSlug: slug,
    courseTitle: course.course.title,
    outline: tree,
    currentId: lessonId,
    doneIds,
    number: index + 1,
    total: flat.length,
    joinError: query.e,
  };

  if (content === 'locked') {
    return { ...shared, state: 'locked' as const, title: flat[index]?.title ?? null };
  }

  const { lesson } = content;
  const mine = progress?.lessons.find((row) => row.lesson === lesson._id) ?? null;

  return {
    ...shared,
    state: 'open' as const,
    lesson,
    done: Boolean(mine?.completedAt),
    startAt: mine?.lastPositionSec ?? 0,
    previewing: Boolean(flat[index]?.preview) && access?.allowed === false,
    previous: index > 0 ? flat[index - 1] : null,
    next: index >= 0 && index < flat.length - 1 ? flat[index + 1] : null,
    joinedGroup: query.joined,
    homework: homeworkCard(exams.find((exam) => exam.kind === 'HOMEWORK' && exam.lesson === lesson._id) ?? null, f),
  };
}

function homeworkCard(exam: Awaited<ReturnType<typeof getMyExams>>[number] | null, f: Awaited<ReturnType<typeof getI18n>>['f']) {
  if (!exam) return null;
  const phase = examPhase(exam);
  const when = (iso: string | null) => (iso ? f.dateTime(iso) : null);
  return {
    title: exam.title,
    phase,
    href: examHref(exam._id),
    action: phase === 'OPEN' ? ('start' as const) : phase === 'TAKING' ? ('resume' as const) : phase === 'UPCOMING' ? null : ('view' as const),
    opensAt: phase === 'UPCOMING' ? when(exam.opensAt) : null,
    dueAt: phase === 'OPEN' || phase === 'TAKING' ? when(exam.closesAt) : null,
    result: exam.result,
  };
}

export type HomeworkCardProps = NonNullable<ReturnType<typeof homeworkCard>>;

export type LessonViewProps = Awaited<ReturnType<typeof loadLessonView>>;
export type OpenLessonProps = Extract<LessonViewProps, { state: 'open' }>;
