import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { RecoveryView } from "../_components/recovery/recovery-view";

export const metadata: Metadata = {
  title: "طلبات لم تكتمل",
};

export default async function CheckoutRecoveryPage() {
  const t = await getTranslations("recovery");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <RecoveryView />
    </div>
  );
}
