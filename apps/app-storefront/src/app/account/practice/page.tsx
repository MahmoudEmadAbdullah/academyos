import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { readStudent } from '@/lib/student-session';
import { loadPracticeView } from '@/views/practice/model';
import { pageTitle } from '@/lib/i18n/metadata';

export const generateMetadata = (): Promise<Metadata> => pageTitle('practice');

export const dynamic = 'force-dynamic';

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const query = await searchParams;
  const [model, student] = await Promise.all([loadPracticeView(readStudent(), query), readStudent()]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.practice;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
