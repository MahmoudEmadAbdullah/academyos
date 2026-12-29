import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/custom/page-header";

import { TopUpsView } from "./_components/top-ups-view";

export const metadata: Metadata = {
  title: "طلبات الشحن",
};

export default async function TopUpsPage() {
  const t = await getTranslations("topUps");

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <TopUpsView />
    </div>
  );
}
