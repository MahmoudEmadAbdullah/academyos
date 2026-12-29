import type { Metadata } from "next";

import { TermsArchive } from "../../_components/schedule/terms-archive";

export const metadata: Metadata = { title: "سجلّ الجداول" };

export default function ScheduleTermsPage() {
  return <TermsArchive />;
}
