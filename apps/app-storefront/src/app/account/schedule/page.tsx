import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { pageTitle } from '@/lib/i18n/metadata';
import { readStudent } from '@/lib/student-session';
import { loadScheduleView } from '@/views/schedule/model';

export const generateMetadata = (): Promise<Metadata> => pageTitle('schedule');

export const dynamic = 'force-dynamic';

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ week?: string; day?: string; attend?: string }> }) {
  const query = await searchParams;
  const [model, student] = await Promise.all([loadScheduleView(readStudent(), query), readStudent()]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.schedule;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
