import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { OrdersView } from "./_components/orders/orders-view";

export const metadata: Metadata = {
  title: "المبيعات",
};

export default async function PaymentsPage() {
  const t = await getTranslations("payments.orders");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <OrdersView />
    </div>
  );
}
