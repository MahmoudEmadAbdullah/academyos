import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/custom/page-header";

import { AffiliatesView } from "../_components/affiliates-view";

export const metadata: Metadata = {
  title: "المسوّقون",
};

export default async function Page() {
  const t = await getTranslations("affiliates");

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <AffiliatesView />
    </div>
  );
}
