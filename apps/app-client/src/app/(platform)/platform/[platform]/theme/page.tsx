import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ThemeWorkspace } from "./_components/theme-workspace";

export const metadata: Metadata = {
  title: "القوالب",
};

export default async function PlatformThemePage() {
  const t = await getTranslations("theme");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <ThemeWorkspace />
    </div>
  );
}
