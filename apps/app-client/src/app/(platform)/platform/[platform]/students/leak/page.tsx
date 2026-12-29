import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LeakView } from "../_components/leak/leak-view";

export const metadata: Metadata = { title: "كشف مصدر التسريب" };

export default async function LeakDetectorPage() {
  const t = await getTranslations("leak");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <LeakView />
    </div>
  );
}
