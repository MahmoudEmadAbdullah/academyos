import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { SharingAlertsView } from "../_components/sharing/sharing-alerts-view";

export const metadata: Metadata = { title: "الحسابات المشتركة" };

export default async function SharingAlertsPage() {
  const t = await getTranslations("sharing");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <SharingAlertsView />
    </div>
  );
}
