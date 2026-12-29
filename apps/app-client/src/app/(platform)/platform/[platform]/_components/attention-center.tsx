"use client";

import Link from "next/link";
import {
  type TablerIcon,
  IconArrowUpRight,
  IconBulb,
  IconCircleCheck,
  IconClipboardCheck,
  IconMoonStars,
  IconRefresh,
  IconSchool,
  IconTrendingDown,
} from "@easy-edu/icons";
import { useLocale, useTranslations } from "next-intl";

import { useOrdersSummary } from "@/hooks/platforms/use-orders-summary";
import { INSIGHT_ACTION_PATHS } from "@/lib/constants/insight-actions.constant";
import { pickText } from "@academyos/frontend-shared/lib/utils/localized-text";
import { platformHref } from "@/lib/utils/platform-path";

import { usePlatformHealth } from "../analytics/_hooks/use-platform-health";
import { usePlatformInsights } from "../analytics/_hooks/use-platform-insights";

type Item = {
  key: string;
  icon: TablerIcon;
  title: string;
  hint: string;
  href: string;
};

export function AttentionCenter({
  subdomain,
  themeUpdateAvailable,
}: {
  subdomain: string;
  themeUpdateAvailable: boolean;
}) {
  const t = useTranslations("overview");
  const locale = useLocale();
  const to = (path: string) => platformHref(subdomain, path);

  const orders = useOrdersSummary();
  const health = usePlatformHealth();
  const insights = usePlatformInsights();

  const items: Item[] = [];

  const awaiting = orders.data?.awaitingReview ?? 0;
  if (awaiting > 0) {
    items.push({
      key: "reviews",
      icon: IconClipboardCheck,
      title: t("attention.reviews", { count: awaiting }),
      hint: t("attention.reviewsHint"),
      href: to("/payments/review"),
    });
  }

  const stage = health.data?.stage;
  const metrics = health.data?.metrics;
  if (metrics && metrics.coursesPublished === 0) {
    items.push({
      key: "publish",
      icon: IconSchool,
      title: t("attention.publish"),
      hint: metrics.studentsTotal > 0 ? t("attention.publishHintStudents", { count: metrics.studentsTotal }) : t("attention.publishHint"),
      href: to("/courses"),
    });
  }
  if (stage === "DECLINING" && metrics) {
    items.push({
      key: "declining",
      icon: IconTrendingDown,
      title: t("attention.declining"),
      hint: t("attention.decliningHint", { now: metrics.enrollments30, before: metrics.enrollmentsPrev30 }),
      href: to("/analytics"),
    });
  }
  if (stage === "DORMANT") {
    items.push({
      key: "dormant",
      icon: IconMoonStars,
      title: t("attention.dormant"),
      hint: t("attention.dormantHint"),
      href: to("/students"),
    });
  }

  if (themeUpdateAvailable) {
    items.push({
      key: "theme",
      icon: IconRefresh,
      title: t("attention.theme"),
      hint: t("attention.themeHint"),
      href: to("/theme"),
    });
  }

  const recommendation = insights.data?.[0]?.recommendations[0];
  const recommended = pickText(recommendation?.title, locale);
  const recommendedHref = to(INSIGHT_ACTION_PATHS[recommendation?.action ?? ""] ?? "/analytics?tab=insight");
  if (recommendation && recommended && !items.some((item) => item.href === recommendedHref)) {
    items.push({
      key: "insight",
      icon: IconBulb,
      title: recommended,
      hint: pickText(recommendation.reason, locale) ?? "",
      href: recommendedHref,
    });
  }

  const loading = orders.isPending && health.isPending && insights.isPending;
  if (loading) return null;

  const shown = items.slice(0, 4);

  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <header className="flex items-center justify-between gap-3 border-b px-5 py-4">
        <div>
          <h2 className="text-base font-semibold">{t("attention.title")}</h2>
          <p className="text-xs text-muted-foreground">{t("attention.subtitle")}</p>
        </div>
        {shown.length > 0 && (
          <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground tabular-nums">
            {shown.length}
          </span>
        )}
      </header>

      {shown.length === 0 ? (
        <div className="flex items-center gap-3 px-5 py-6">
          <IconCircleCheck className="size-6 shrink-0 text-icon" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium">{t("attention.clearTitle")}</p>
            <p className="text-xs text-muted-foreground">{t("attention.clearHint")}</p>
          </div>
        </div>
      ) : (
        <ul className="divide-y">
          {shown.map((item) => (
            <li key={item.key}>
              <Link href={item.href} className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-secondary/40">
                <item.icon className="size-6 shrink-0 text-icon" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium" dir="auto">{item.title}</span>
                  <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground" dir="auto">{item.hint}</span>
                </span>
                <IconArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:text-primary rtl:-scale-x-100" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
