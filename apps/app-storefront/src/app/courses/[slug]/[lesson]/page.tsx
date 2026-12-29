import type { Metadata } from 'next';
import { getI18n } from '@/lib/i18n/current';
import { PlatformShell } from '@/components/PlatformShell';
import { getLessonContent } from '@/lib/courses';
import { readStudent } from '@/lib/student-session';
import { loadLessonView } from '@/views/lesson/model';

interface Props {
  params: Promise<{ slug: string; lesson: string }>;
  searchParams: Promise<{ e?: string; joined?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lesson } = await params;
  const student = await readStudent();
  if (!student?.phone) return { robots: { index: false } };

  const [content, { m }] = await Promise.all([getLessonContent(slug, lesson), getI18n()]);
  const title = content === 'locked' ? m.lesson.locked : (content?.lesson.title ?? m.lesson.missing);
  return { title, robots: { index: false } };
}

export const dynamic = 'force-dynamic';

export default async function LessonPage({ params, searchParams }: Props) {
  const [{ slug, lesson }, query] = await Promise.all([params, searchParams]);
  const student = await readStudent();
  const model = await loadLessonView(slug, lesson, student, query);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.lesson;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
