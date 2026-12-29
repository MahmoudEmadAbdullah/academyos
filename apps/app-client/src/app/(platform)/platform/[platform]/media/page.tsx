import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { MediaView } from "./_components/media-view";
import { UsageBar } from "./_components/usage-bar";

export const metadata: Metadata = {
  title: "مكتبة الوسائط",
};

export default async function PlatformMediaPage() {
  const t = await getTranslations("media");

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>

        <UsageBar />
      </header>

      <MediaView />
    </div>
  );
}
