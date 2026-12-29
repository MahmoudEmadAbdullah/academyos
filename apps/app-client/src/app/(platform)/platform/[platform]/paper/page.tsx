import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ExamsView } from "../exams/_components/exams-view";

export const metadata: Metadata = {
  title: "التصحيح الورقي",
};

export default async function PaperExamsPage() {
  const t = await getTranslations("exams.paper");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <ExamsView delivery="PAPER" />
    </div>
  );
}
