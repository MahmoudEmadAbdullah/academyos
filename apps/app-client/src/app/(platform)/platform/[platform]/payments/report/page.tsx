import type { Metadata } from "next";

import { ReportView } from "../_components/tuition/report-view";

export const metadata: Metadata = { title: "تقارير التحصيل" };

export default function TuitionReportPage() {
  return <ReportView />;
}
