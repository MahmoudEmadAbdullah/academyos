import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { readStudent } from '@/lib/student-session';
import { loadAccountView } from '@/views/account/model';
import { pageTitle } from '@/lib/i18n/metadata';

export const generateMetadata = (): Promise<Metadata> => pageTitle('account');

export const dynamic = 'force-dynamic';

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string; joined?: string; ge?: string; gs?: string }>;
}) {
  const query = await searchParams;
  const [model, student] = await Promise.all([loadAccountView(readStudent(), query), readStudent()]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.account;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
