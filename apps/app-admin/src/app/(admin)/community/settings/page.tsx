import type { Metadata } from "next";

import { SettingsView } from "../_components/settings-view";

export const metadata: Metadata = { title: "أقسام المجتمع" };

export default function CommunitySettingsViewPage() {
  return <SettingsView />;
}
