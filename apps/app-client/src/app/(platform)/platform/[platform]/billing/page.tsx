import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { BillingView } from "./_components/billing-view";

export const metadata: Metadata = {
  title: "الباقة والفوترة",
};

export default async function BillingPage() {
  const t = await getTranslations("billing");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <BillingView />
    </div>
  );
}
