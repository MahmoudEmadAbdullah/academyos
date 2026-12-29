import { PlatformShell } from '@/components/PlatformShell';
import { getI18n } from '@/lib/i18n/current';
import { readStudent } from '@/lib/student-session';

export async function ViewLoading({
  view,
}: {
  view: 'courseLoading' | 'lessonLoading' | 'accountLoading' | 'checkoutLoading';
}) {
  const [student, { m }] = await Promise.all([readStudent(), getI18n()]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views[view];
        return <View m={m} />;
      }}
    </PlatformShell>
  );
}
