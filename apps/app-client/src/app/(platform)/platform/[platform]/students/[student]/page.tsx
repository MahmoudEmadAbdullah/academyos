import type { Metadata } from "next";

import { StudentRecordView } from "../_components/student-record-view";

export const metadata: Metadata = { title: "ملف الطالب" };

export default async function StudentRecordPage({ params }: { params: Promise<{ student: string }> }) {
  const { student } = await params;
  return <StudentRecordView studentId={student} />;
}
