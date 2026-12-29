import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { readStudent } from '@/lib/student-session';
import { loadPlansView } from '@/views/plans/model';
import { pageTitle } from '@/lib/i18n/metadata';

export const generateMetadata = (): Promise<Metadata> => pageTitle('plans', { index: true });

export default async function PlansPage() {
  const [model, student] = await Promise.all([loadPlansView(), readStudent()]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.plans;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
