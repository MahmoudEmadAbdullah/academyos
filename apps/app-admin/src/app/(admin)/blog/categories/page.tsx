import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { CategoriesView } from "../_components/taxonomy-views";

export const metadata: Metadata = {
  title: "أقسام المدوّنة",
};

export default async function BlogCategoriesViewPage() {
  const t = await getTranslations("blog.categories");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>
      <CategoriesView />
    </div>
  );
}
