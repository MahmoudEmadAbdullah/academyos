import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { Suspense } from "react";
import { redirect } from "next/navigation";

import { platformHref } from "@/lib/utils/platform-path";

import { ScheduleTabs } from "../_components/schedule/schedule-tabs";

export const metadata: Metadata = {
  title: "جدول الحصص",
};

export default async function CourseSchedulePage({ params, searchParams }: PageProps<"/platform/[platform]/courses/schedule">) {
  if ((await searchParams).tab === "attendance") {
    const { platform } = await params;
    redirect(platformHref(decodeURIComponent(platform), "/students/attendance"));
  }
  const t = await getTranslations("schedule");

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </header>

      <Suspense>
        <ScheduleTabs />
      </Suspense>
    </div>
  );
}
