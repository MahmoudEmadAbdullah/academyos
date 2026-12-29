import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { readStudent } from '@/lib/student-session';
import { loadOrdersView } from '@/views/orders/model';
import { pageTitle } from '@/lib/i18n/metadata';

export const generateMetadata = (): Promise<Metadata> => pageTitle('orders');

export const dynamic = 'force-dynamic';

export default async function MyOrdersPage() {
  const [model, student] = await Promise.all([loadOrdersView(readStudent()), readStudent()]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.orders;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
