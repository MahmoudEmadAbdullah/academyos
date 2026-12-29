import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { CouponsView } from "../_components/coupons/coupons-view";

export const metadata: Metadata = {
  title: "كوبونات الخصم",
};

export default async function CourseCouponsPage() {
  const t = await getTranslations("coupons");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <CouponsView />
    </div>
  );
}
