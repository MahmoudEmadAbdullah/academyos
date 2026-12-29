import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/custom/page-header";

import { PayoutsView } from "../_components/payouts-view";

export const metadata: Metadata = {
  title: "طلبات سحب الأرباح",
};

export default async function Page() {
  const t = await getTranslations("affiliates");

  return (
    <div className="space-y-6">
      <PageHeader title={t("payoutsTitle")} subtitle={t("payoutsSubtitle")} />
      <PayoutsView />
    </div>
  );
}
