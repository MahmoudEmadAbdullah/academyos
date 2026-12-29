import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { getI18n } from '@/lib/i18n/current';
import { getStudentProfile } from '@/lib/profile';
import { readStudent } from '@/lib/student-session';
import { loadProfileView } from '@/views/profile/model';

interface Props {
  params: Promise<{ token: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const [{ m }, profile] = await Promise.all([getI18n(), getStudentProfile(decodeURIComponent(token))]);
  return {
    title: profile?.name ? m.profile.pageTitle(profile.name) : m.pages.profile,
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
  };
}

export const dynamic = 'force-dynamic';

export default async function ProfilePage({ params }: Props) {
  const { token } = await params;
  const [model, student] = await Promise.all([loadProfileView(decodeURIComponent(token)), readStudent()]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.profile;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
