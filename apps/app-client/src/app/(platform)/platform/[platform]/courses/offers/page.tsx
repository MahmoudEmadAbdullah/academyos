import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { OffersView } from "../_components/offers/offers-view";

export const metadata: Metadata = {
  title: "باقات الاشتراك",
};

export default async function CourseOffersPage() {
  const t = await getTranslations("offers");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <OffersView />
    </div>
  );
}
