import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { getStoreCourse } from '@/lib/courses';
import { getPage } from '@/lib/page-data';
import { getI18n } from '@/lib/i18n/current';
import { languageAlternates } from '@/lib/i18n/metadata';
import { courseHref } from '@/lib/routes';
import { readStudent } from '@/lib/student-session';
import { loadCourseView } from '@/views/course/model';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    e?: string;
    joined?: string;
    review?: string;
    re?: string;
  }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [data, { m }] = await Promise.all([getStoreCourse(slug), getI18n()]);
  if (!data) return { title: m.pages.courseMissing };

  return {
    title: data.course.title,
    description: data.course.description ?? undefined,
    alternates: await languageAlternates(courseHref(slug)),
  };
}

export default async function CoursePage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const [model, student] = await Promise.all([loadCourseView(slug, query), readStudent(), getPage('/')]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.course;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
