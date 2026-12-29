import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { InstructorsView } from "../_components/instructors/instructors-view";

export const metadata: Metadata = {
  title: "المدرّسون",
};

export default async function InstructorsPage() {
  const t = await getTranslations("instructors");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <InstructorsView />
    </div>
  );
}
