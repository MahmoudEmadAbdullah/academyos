import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/custom/page-header";

import { ReviewsView } from "../_components/reviews-view";

export const metadata: Metadata = {
  title: "إحالات للمراجعة",
};

export default async function Page() {
  const t = await getTranslations("affiliates");

  return (
    <div className="space-y-6">
      <PageHeader title={t("reviewsTitle")} subtitle={t("reviewsSubtitle")} />
      <ReviewsView />
    </div>
  );
}
