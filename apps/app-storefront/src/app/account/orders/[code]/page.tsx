import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { readStudent } from '@/lib/student-session';
import { loadOrderView } from '@/views/order/model';
import { pageTitle } from '@/lib/i18n/metadata';

export const generateMetadata = (): Promise<Metadata> => pageTitle('order');

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ e?: string; sent?: string; cancelled?: string }>;
}

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ code }, query] = await Promise.all([params, searchParams]);
  const [model, student] = await Promise.all([loadOrderView(code, readStudent(), query), readStudent()]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.order;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
