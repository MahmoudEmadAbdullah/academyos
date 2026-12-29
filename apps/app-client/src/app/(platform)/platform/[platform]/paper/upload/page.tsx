import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PaperUploadPage } from "../../exams/_components/paper-overview-views";

export const metadata: Metadata = {
  title: "رفع الأوراق",
};

export default async function Page() {
  const t = await getTranslations("exams.paper.overview");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("upload.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("upload.subtitle")}</p>
      </header>

      <PaperUploadPage />
    </div>
  );
}
