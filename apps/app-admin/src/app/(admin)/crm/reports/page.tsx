import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/custom/page-header";

import { ReportView } from "../_components/report-view";

export const metadata: Metadata = {
  title: "أداء المبيعات",
};

export default async function Page() {
  const t = await getTranslations("crm");

  return (
    <div className="space-y-6">
      <PageHeader title={t("report.title")} subtitle={t("report.subtitle")} />
      <ReportView />
    </div>
  );
}
