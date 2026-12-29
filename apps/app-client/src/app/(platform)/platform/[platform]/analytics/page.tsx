import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { toAnalyticsTab } from "./_components/analytics-tab";
import { AnalyticsTabs } from "./_components/analytics-tabs";

export const metadata: Metadata = {
  title: "تحليلات المنصّة",
};

export default async function PlatformAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [t, { tab }] = await Promise.all([getTranslations("analytics"), searchParams]);

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <AnalyticsTabs initialTab={toAnalyticsTab(tab)} />
    </div>
  );
}
