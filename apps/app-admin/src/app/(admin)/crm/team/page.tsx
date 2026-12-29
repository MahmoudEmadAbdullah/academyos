import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/custom/page-header";

import { TeamView } from "../_components/team-view";

export const metadata: Metadata = {
  title: "فريق المبيعات",
};

export default async function Page() {
  const t = await getTranslations("crm");

  return (
    <div className="space-y-6">
      <PageHeader title={t("team.title")} subtitle={t("team.subtitle")} />
      <TeamView />
    </div>
  );
}
