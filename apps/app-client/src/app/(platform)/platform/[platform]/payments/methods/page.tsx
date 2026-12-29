import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PaymentMethodsView } from "../_components/methods/payment-methods-view";

export const metadata: Metadata = {
  title: "طرق الدفع",
};

export default async function PaymentMethodsPage() {
  const t = await getTranslations("payments.methods");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <PaymentMethodsView />
    </div>
  );
}
