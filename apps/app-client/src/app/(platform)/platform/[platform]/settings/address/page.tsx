import { redirect } from "next/navigation";

import { SETTINGS_ROOT } from "@/lib/constants/navigation.constant";
import { platformHref } from "@/lib/utils/platform-path";

export default async function SettingsAddressPage({
  params,
}: PageProps<"/platform/[platform]/settings/address">) {
  const { platform } = await params;
  redirect(platformHref(decodeURIComponent(platform), `${SETTINGS_ROOT}/domains`));
}
