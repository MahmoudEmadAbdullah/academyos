import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";

import { CoursesView } from "./_components/courses-view";

export const metadata: Metadata = {
  title: "الكورسات",
};

export default async function PlatformCoursesPage() {
  const t = await getTranslations("courses");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <Suspense>
        <CoursesView />
      </Suspense>
    </div>
  );
}
