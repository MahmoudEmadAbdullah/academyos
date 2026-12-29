import type { Metadata } from "next";

import { TeamView } from "../_components/team/team-view";

export const metadata: Metadata = { title: "الإعدادات · الفريق والصلاحيات" };

export default function SettingsTeamPage() {
  return <TeamView />;
}
