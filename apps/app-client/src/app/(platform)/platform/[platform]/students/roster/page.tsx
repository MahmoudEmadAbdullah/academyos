import type { Metadata } from "next";

import { RosterView } from "../_components/roster/roster-view";

export const metadata: Metadata = { title: "كشوف الطلاب" };

export default function StudentRosterPage() {
  return <RosterView />;
}
