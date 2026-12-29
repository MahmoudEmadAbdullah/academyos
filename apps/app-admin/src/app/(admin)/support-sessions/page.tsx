import type { Metadata } from "next";

import { SupportSessionsView } from "./_components/support-sessions-view";

export const metadata: Metadata = {
  title: "سجلّ جلسات الدعم",
};

export default function SupportSessionsPage() {
  return <SupportSessionsView />;
}
