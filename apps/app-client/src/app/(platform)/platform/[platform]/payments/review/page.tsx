import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ReviewQueue } from "../_components/review/review-queue";

export const metadata: Metadata = {
  title: "مراجعة التحويلات",
};

export default async function PaymentsReviewPage() {
  const t = await getTranslations("payments.review");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <ReviewQueue />
    </div>
  );
}
