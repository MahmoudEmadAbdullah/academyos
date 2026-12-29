import type { Metadata } from "next";

import { AttendanceView } from "../../_components/schedule/attendance-view";

export const metadata: Metadata = { title: "حضور الحصّة" };

export default async function SessionAttendancePage({
  params,
  searchParams,
}: {
  params: Promise<{ session: string }>;
  searchParams: Promise<{ start?: string }>;
}) {
  const [{ session }, { start }] = await Promise.all([params, searchParams]);
  return <AttendanceView sessionId={session} autoShow={start === "1"} />;
}
