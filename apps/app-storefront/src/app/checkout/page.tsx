import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { getI18n } from '@/lib/i18n/current';
import { readStudent } from '@/lib/student-session';
import { loadCheckoutView } from '@/views/checkout/model';

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.checkout.title, robots: { index: false } };
}

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: Promise<{ course?: string; offer?: string; coupon?: string; e?: string }>;
}

export default async function CheckoutPage({ searchParams }: Props) {
  const query = await searchParams;
  const [model, student] = await Promise.all([loadCheckoutView(readStudent(), query), readStudent()]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.checkout;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
