import { redirect } from "next/navigation";

import { platformHref } from "@/lib/utils/platform-path";

export default async function OldAttendancePage({ params }: PageProps<"/platform/[platform]/courses/schedule/attendance">) {
  const { platform } = await params;
  redirect(platformHref(decodeURIComponent(platform), "/students/attendance"));
}
