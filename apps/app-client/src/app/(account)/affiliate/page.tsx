import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { IconChartBar } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { AFFILIATE_ANALYTICS_ROUTE } from "@/lib/constants/auth.constant";

import { AffiliateView } from "./_components/affiliate-view";

export const metadata: Metadata = {
  title: "التسويق بالعمولة",
};

export default async function AffiliatePage() {
  const t = await getTranslations("affiliate");

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button variant="outline" nativeButton={false} render={<Link href={AFFILIATE_ANALYTICS_ROUTE} />}>
          <IconChartBar data-icon="inline-start" />
          {t("analytics.open")}
        </Button>
      </header>

      <AffiliateView />
    </div>
  );
}
