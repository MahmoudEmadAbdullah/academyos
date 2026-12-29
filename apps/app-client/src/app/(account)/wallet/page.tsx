import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { WalletView } from "@/components/features/billing/wallet/wallet-view";

export const metadata: Metadata = {
  title: "المحفظة",
};

export default async function WalletPage() {
  const t = await getTranslations("wallet");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <WalletView />
    </div>
  );
}
