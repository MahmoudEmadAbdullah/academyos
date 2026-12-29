import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PlatformShell } from '@/components/PlatformShell';
import { SectionRenderer } from '@/components/SectionRenderer';
import { getStoreCourses } from '@/lib/courses';
import { coursesSection } from '@/lib/course-section';
import { getI18n } from '@/lib/i18n/current';
import { languageAlternates } from '@/lib/i18n/metadata';
import { getInstructorSchedule, getStoreInstructor } from '@/lib/instructors';
import { instructorHref } from '@/lib/routes';
import { readStudent } from '@/lib/student-session';
import { InstructorHero, InstructorSchedule } from '@/views/course/InstructorParts';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const instructor = await getStoreInstructor(slug);
  if (!instructor) return {};
  return {
    title: instructor.name,
    description: instructor.title ?? instructor.bio?.slice(0, 160) ?? undefined,
    alternates: await languageAlternates(instructorHref(instructor.slug)),
  };
}

export default async function InstructorPage({ params }: Params) {
  const { slug } = await params;
  const [instructor, courses, student, { m, f, locale }, slots] = await Promise.all([
    getStoreInstructor(slug),
    getStoreCourses(slug),
    readStudent(),
    getI18n(),
    getInstructorSchedule(slug),
  ]);
  if (!instructor) notFound();

  const rating =
    instructor.ratingAverage !== null && instructor.ratingCount > 0
      ? m.instructors.rating(f.number(instructor.ratingAverage, 1), instructor.ratingCount)
      : null;

  return (
    <PlatformShell student={student}>
      {({ layout, platform }) => (
        <>
          <div className="sc-container">
            <InstructorHero instructor={instructor} m={m} rating={rating} />
          </div>
          <InstructorSchedule slots={slots} m={m} locale={locale} name={instructor.name} />
          {courses.length ? (
            <SectionRenderer
              sections={[coursesSection(courses, m, { id: 'instructor-courses', title: m.instructors.allCourses(instructor.name) })]}
              theme={layout}
              platform={platform}
            />
          ) : (
            <p className="sc-container sc-tutor-empty">{m.instructors.noCourses}</p>
          )}
        </>
      )}
    </PlatformShell>
  );
}
