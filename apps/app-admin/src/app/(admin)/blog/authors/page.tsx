import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AuthorsView } from "../_components/taxonomy-views";

export const metadata: Metadata = {
  title: "كتّاب المدوّنة",
};

export default async function BlogAuthorsViewPage() {
  const t = await getTranslations("blog.authors");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>
      <AuthorsView />
    </div>
  );
}
