import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { StudentsView } from "./_components/students-view";

export const metadata: Metadata = {
  title: "الطلاب",
};

export default async function PlatformStudentsPage() {
  const t = await getTranslations("students");

  return (
    <div className="space-y-4">
      <header>
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
      </header>

      <StudentsView />
    </div>
  );
}
