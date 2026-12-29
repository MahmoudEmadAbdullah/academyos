import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { StudentCardsView } from "../_components/cards/student-cards-view";

export const metadata: Metadata = {
  title: "بطاقات الطلاب",
};

export default async function StudentCardsPage() {
  const t = await getTranslations("studentCards");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <StudentCardsView />
    </div>
  );
}
