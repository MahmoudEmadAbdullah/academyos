import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PostsView } from "./_components/posts-view";

export const metadata: Metadata = {
  title: "المدوّنة",
};

export default async function BlogPage() {
  const t = await getTranslations("blog");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>
      <PostsView />
    </div>
  );
}
