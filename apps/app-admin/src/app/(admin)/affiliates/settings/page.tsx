import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/custom/page-header";

import { SettingsView } from "../_components/settings-view";

export const metadata: Metadata = {
  title: "إعدادات البرنامج",
};

export default async function Page() {
  const t = await getTranslations("affiliates");

  return (
    <div className="space-y-6">
      <PageHeader title={t("settingsTitle")} subtitle={t("settingsSubtitle")} />
      <SettingsView />
    </div>
  );
}
