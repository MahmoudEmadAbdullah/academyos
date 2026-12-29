import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/custom/page-header";

import { PipelineView } from "../_components/pipeline-view";

export const metadata: Metadata = {
  title: "مسار المبيعات",
};

export default async function Page() {
  const t = await getTranslations("crm");

  return (
    <div className="space-y-6">
      <PageHeader title={t("pipeline.title")} subtitle={t("pipeline.subtitle")} />
      <PipelineView />
    </div>
  );
}
