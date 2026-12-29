import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ReviewsView } from "../_components/reviews/reviews-view";

export const metadata: Metadata = {
  title: "آراء الطلاب",
};

export default async function CourseReviewsPage() {
  const t = await getTranslations("courseReviews");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <ReviewsView />
    </div>
  );
}
