import { redirect } from "next/navigation";

import { platformHref } from "@/lib/utils/platform-path";

export default async function OldAttendanceSheetsPage({ params }: PageProps<"/platform/[platform]/courses/schedule/sheets">) {
  const { platform } = await params;
  redirect(platformHref(decodeURIComponent(platform), "/students/attendance-sheets"));
}
