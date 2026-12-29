import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { GuardiansView } from "../_components/guardians/guardians-view";

export const metadata: Metadata = { title: "أولياء الأمور" };

export default async function GuardiansPage() {
  const t = await getTranslations("guardians");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <GuardiansView />
    </div>
  );
}
