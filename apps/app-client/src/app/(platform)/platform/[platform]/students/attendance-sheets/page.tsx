import type { Metadata } from "next";

import { AttendanceSheets } from "../../courses/_components/schedule/attendance-sheets";

export const metadata: Metadata = { title: "كشوف الحضور" };

export default function AttendanceSheetsPage() {
  return <AttendanceSheets />;
}
