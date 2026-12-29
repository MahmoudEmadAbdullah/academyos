import { redirect } from "next/navigation";

import { platformHref } from "@/lib/utils/platform-path";

export default async function SettingsBranchesPage({ params }: PageProps<"/platform/[platform]/settings/branches">) {
  const { platform } = await params;
  redirect(platformHref(decodeURIComponent(platform), "/courses/schedule/rooms"));
}
