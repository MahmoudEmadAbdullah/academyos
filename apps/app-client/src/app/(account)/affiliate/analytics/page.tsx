import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { IconArrowRight } from "@easy-edu/icons";

import { AFFILIATE_ROUTE } from "@/lib/constants/auth.constant";

import { AnalyticsView } from "../_components/analytics-view";

export const metadata: Metadata = {
  title: "تحليلات الإحالات",
};

export default async function AffiliateAnalyticsPage() {
  const t = await getTranslations("affiliate");

  return (
    <div className="space-y-4">
      <header className="space-y-2">
        <Link href={AFFILIATE_ROUTE} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <IconArrowRight className="size-4 ltr:rotate-180" aria-hidden="true" />
          {t("title")}
        </Link>
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("analytics.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("analytics.subtitle")}</p>
        </div>
      </header>

      <AnalyticsView />
    </div>
  );
}
