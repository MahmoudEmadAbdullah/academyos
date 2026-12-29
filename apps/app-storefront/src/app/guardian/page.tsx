import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { getI18n } from '@/lib/i18n/current';
import { readStudent } from '@/lib/student-session';
import { loadGuardianView } from '@/views/guardian/model';

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.guardian.title, robots: { index: false, follow: false }, referrer: 'no-referrer' };
}

export const dynamic = 'force-dynamic';

export default async function GuardianPage({ searchParams }: { searchParams: Promise<{ child?: string; report?: string }> }) {
  const query = await searchParams;
  const [model, student] = await Promise.all([loadGuardianView(query), readStudent()]);
  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.guardian;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
