import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { readStudent } from '@/lib/student-session';
import { loadExamsView } from '@/views/exams/model';
import { pageTitle } from '@/lib/i18n/metadata';

export const generateMetadata = (): Promise<Metadata> => pageTitle('exams');

export const dynamic = 'force-dynamic';

export default async function MyExamsPage() {
  const [model, student] = await Promise.all([loadExamsView(readStudent()), readStudent()]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.exams;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
