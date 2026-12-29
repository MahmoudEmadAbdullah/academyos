import { Suspense } from "react";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { getPlatformOverview, type PlatformOverview } from "@/lib/apis/overview.api";
import { requirePlatform } from "@/lib/server/get-platform";
import { getTranslations } from "next-intl/server";

import { ActivityFeed } from "./_components/activity-feed";
import { AnalyticsSummary } from "./_components/analytics-summary";
import { AttentionCenter } from "./_components/attention-center";
import { InsightTeaser } from "./_components/insight-teaser";
import { PlatformHero } from "./_components/platform-hero";
import { PulseCards } from "./_components/pulse-cards";
import { QuickActions } from "./_components/quick-actions";
import { RecentStudents } from "./_components/recent-students";
import { SetupChecklist } from "./_components/setup-checklist";
import { StatusTiles } from "./_components/status-tiles";
import { TodayDesk } from "./_components/today-desk";

export default async function PlatformOverviewPage({
  params,
}: PageProps<"/platform/[platform]">) {
  const active = await requirePlatform(params);
  const { platform } = active;
  if (active.access?.scopedCourses) {
    const t = await getTranslations("overview.scoped");
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="rounded-2xl border bg-card px-5 py-4">
          <h1 className="text-xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </header>
        <PulseCards subdomain={platform.subdomain} />
        <QuickActions />
        <TodayDesk subdomain={platform.subdomain} />
        <ActivityFeed subdomain={platform.subdomain} />
      </div>
    );
  }
  const overview = getPlatformOverview();

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="min-w-0 space-y-5">
        <PlatformHero platform={platform} />
        <AnalyticsSummary subdomain={platform.subdomain} />
        <PulseCards subdomain={platform.subdomain} />
        <TodayDesk subdomain={platform.subdomain} />
        <ActivityFeed subdomain={platform.subdomain} />
        <Suspense fallback={<Skeleton className="h-32 rounded-2xl" />}>
          <WithOverview overview={overview}>{(data) => <RecentStudents subdomain={platform.subdomain} summary={data.students} />}</WithOverview>
        </Suspense>
        <Suspense fallback={<Skeleton className="h-24 rounded-2xl" />}>
          <WithOverview overview={overview}>{(data) => <StatusTiles subdomain={platform.subdomain} overview={data} />}</WithOverview>
        </Suspense>
      </div>

      <div className="min-w-0 space-y-5">
        <InsightTeaser subdomain={platform.subdomain} />
        <QuickActions compact />
        <Suspense fallback={null}>
          <WithOverview overview={overview}>
            {(data) => <AttentionCenter subdomain={platform.subdomain} themeUpdateAvailable={Boolean(data.themeUpdate?.available)} />}
          </WithOverview>
        </Suspense>
        <Suspense fallback={<Skeleton className="h-72 rounded-2xl" />}>
          <WithOverview overview={overview}>{(data) => <SetupChecklist platform={platform} overview={data} />}</WithOverview>
        </Suspense>
      </div>
    </div>
  );
}

async function WithOverview({
  overview,
  children,
}: {
  overview: Promise<PlatformOverview>;
  children: (data: PlatformOverview) => React.ReactNode;
}) {
  return children(await overview);
}
