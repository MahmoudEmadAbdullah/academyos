import { redirect } from "next/navigation";

import { SETTINGS_NAV } from "@/lib/constants/navigation.constant";
import { platformHref } from "@/lib/utils/platform-path";

export default async function SettingsIndexPage({
  params,
}: PageProps<"/platform/[platform]/settings">) {
  const { platform } = await params;
  redirect(platformHref(decodeURIComponent(platform), SETTINGS_NAV[0].href));
}
