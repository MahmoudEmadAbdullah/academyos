import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AtRiskView } from "../_components/at-risk/at-risk-view";

export const metadata: Metadata = {
  title: "متابعة الطلاب",
};

export default async function AtRiskStudentsPage() {
  const t = await getTranslations("atRisk");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <AtRiskView />
    </div>
  );
}
