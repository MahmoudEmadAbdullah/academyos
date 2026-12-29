import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { MenusView } from "./_components/menus-view";

export const metadata: Metadata = {
  title: "القوائم",
};

export default async function MenusPage() {
  const t = await getTranslations("menus");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <MenusView />
    </div>
  );
}
