import { redirect } from 'next/navigation';
import { ATTEND_PARAM } from '@/lib/attendance-types';
import { SCHEDULE_SLUG } from '@/lib/schedule-types';

export const dynamic = 'force-dynamic';

export default async function AttendPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  redirect(`${SCHEDULE_SLUG}?${ATTEND_PARAM}=${encodeURIComponent(code.slice(0, 80))}`);
}
