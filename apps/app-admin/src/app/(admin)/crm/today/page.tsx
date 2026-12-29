import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/custom/page-header";

import { MyDayView } from "../_components/my-day-view";

export const metadata: Metadata = {
  title: "يومي",
};

export default async function Page() {
  const t = await getTranslations("crm");

  return (
    <div className="space-y-6">
      <PageHeader title={t("today.title")} subtitle={t("today.subtitle")} />
      <MyDayView />
    </div>
  );
}
