import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PaperReviewPage } from "../../exams/_components/paper-overview-views";

export const metadata: Metadata = {
  title: "مراجعة الأوراق",
};

export default async function Page() {
  const t = await getTranslations("exams.paper.overview");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("review.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("review.subtitle")}</p>
      </header>

      <PaperReviewPage />
    </div>
  );
}
