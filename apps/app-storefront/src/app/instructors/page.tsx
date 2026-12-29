import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { getI18n } from '@/lib/i18n/current';
import { languageAlternates } from '@/lib/i18n/metadata';
import { getStoreInstructors } from '@/lib/instructors';
import { INSTRUCTORS_SLUG } from '@/lib/routes';
import { readStudent } from '@/lib/student-session';
import { InstructorGrid } from '@/views/course/InstructorParts';

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.instructors.listTitle, alternates: await languageAlternates(INSTRUCTORS_SLUG) };
}

export default async function InstructorsPage() {
  const [instructors, student, { m, f }] = await Promise.all([getStoreInstructors(), readStudent(), getI18n()]);
  const stars = (person: (typeof instructors)[number]) =>
    person.ratingAverage !== null && person.ratingCount > 0 ? m.instructors.stars(f.number(person.ratingAverage, 1)) : null;

  return (
    <PlatformShell student={student}>
      {() => (
        <div className="sc-container">
          <header className="sc-tutor-list__head">
            <h1>{m.instructors.listTitle}</h1>
            <p>{m.instructors.listIntro}</p>
          </header>
          {instructors.length ? (
            <InstructorGrid instructors={instructors} m={m} stars={stars} />
          ) : (
            <p className="sc-tutor-empty">{m.instructors.listEmpty}</p>
          )}
        </div>
      )}
    </PlatformShell>
  );
}
