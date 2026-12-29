import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AppsView } from "./_components/apps-view";

export const metadata: Metadata = {
  title: "سوق التطبيقات",
};

export default async function AppsPage() {
  const t = await getTranslations("apps");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("market.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("market.subtitle")}</p>
      </header>

      <AppsView />
    </div>
  );
}
