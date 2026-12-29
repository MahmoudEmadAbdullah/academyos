"use client";

import Link from "next/link";
import { type TablerIcon, IconCash, IconEye, IconNews, IconShoppingCart } from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useTranslations } from "next-intl";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { platformHref } from "@/lib/utils/platform-path";

import { type BlogAnalytics, useBlogAnalytics } from "../_hooks/use-blog-analytics";
import type { AnalyticsPeriod } from "../_hooks/use-platform-analytics";

function delta(current: number, previous: number): number | null {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function BlogView({ period }: { period: AnalyticsPeriod }) {
  const t = useTranslations("analytics.blog");
  const tp = useTranslations("analytics");
  const { data, isPending, isError, isPlaceholderData } = useBlogAnalytics(period);

  return (
    <div className="space-y-5">
      <p className="text-xs text-muted-foreground">{t("attributionHint")}</p>

      {isError ? (
        <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">{tp("error")}</p>
      ) : isPending || !data ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : (
        <div className={cn("space-y-5 transition-opacity", isPlaceholderData && "opacity-60")}>
          <Totals data={data} />
          <ViewsChart data={data} />
          <PostsTable data={data} />
        </div>
      )}
    </div>
  );
}

function Totals({ data }: { data: BlogAnalytics }) {
  const t = useTranslations("analytics.blog");
  const format = useFormatter();
  const money = useMoneyFormat();
  const { totals } = data;
  const cards: { key: string; icon: TablerIcon; value: string; change: number | null }[] = [
    { key: "views", icon: IconEye, value: format.number(totals.views), change: delta(totals.views, totals.previousViews) },
    { key: "orders", icon: IconShoppingCart, value: format.number(totals.orders), change: delta(totals.orders, totals.previousOrders) },
    { key: "revenue", icon: IconCash, value: money(totals.revenueMinor, totals.currency), change: delta(totals.revenueMinor, totals.previousRevenueMinor) },
    { key: "published", icon: IconNews, value: format.number(totals.published), change: null },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map(({ key, icon: Icon, value, change }) => (
        <div key={key} className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-4 sm:flex-row">
          <Icon className="size-6 shrink-0 text-icon" aria-hidden="true" />
          <div className="min-w-0">
            <dd className="text-2xl font-semibold tabular-nums leading-[1.4]">{value}</dd>
            <dt className="text-sm font-medium">{t(`total.${key}`)}</dt>
            {change !== null && (
              <p className={cn("mt-0.5 text-xs tabular-nums", change >= 0 ? "text-success" : "text-destructive")}>
                {t("change", { value: `${change > 0 ? "+" : ""}${format.number(change)}` })}
              </p>
            )}
          </div>
        </div>
      ))}
    </dl>
  );
}

function ViewsChart({ data }: { data: BlogAnalytics }) {
  const t = useTranslations("analytics.blog");
  const format = useFormatter();
  const max = Math.max(1, ...data.views);

  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="mb-3 text-sm font-semibold">{t("viewsByDay")}</h2>
      {data.views.every((value) => value === 0) ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{t("noViews")}</p>
      ) : (
        <div className="flex h-40 items-end gap-[2px]" role="img" aria-label={t("viewsByDay")}>
          {data.views.map((value, index) => (
            <span
              key={data.days[index]}
              title={`${format.dateTime(new Date(`${data.days[index]}T12:00:00`), { day: "numeric", month: "short" })} — ${format.number(value)}`}
              className="min-w-0 flex-1 rounded-t bg-primary/70 transition-colors hover:bg-primary"
              style={{ height: `${Math.max(value ? 4 : 1, (value / max) * 100)}%` }}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function PostsTable({ data }: { data: BlogAnalytics }) {
  const t = useTranslations("analytics.blog");
  const format = useFormatter();
  const money = useMoneyFormat();
  const { subdomain } = usePlatform();

  if (!data.posts.length) {
    return <p className="rounded-2xl border border-dashed bg-card p-6 text-sm text-muted-foreground">{t("empty")}</p>;
  }

  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <h2 className="border-b px-4 py-3 text-sm font-semibold">{t("posts")}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2 text-start font-medium">{t("column.post")}</th>
              <th className="px-4 py-2 text-end font-medium">{t("column.views")}</th>
              <th className="px-4 py-2 text-end font-medium">{t("column.orders")}</th>
              <th className="px-4 py-2 text-end font-medium">{t("column.revenue")}</th>
              <th className="px-4 py-2 text-end font-medium">{t("column.conversion")}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {data.posts.map((post) => (
              <tr key={post.id}>
                <td className="max-w-80 px-4 py-2.5">
                  {post.deleted ? (
                    <span className="block truncate text-muted-foreground">
                      {post.title} <span className="text-xs">({t("deleted")})</span>
                    </span>
                  ) : (
                    <Link href={platformHref(subdomain, `/blog/${post.id}`)} className="block truncate font-medium hover:text-primary">
                      {post.title}
                    </Link>
                  )}
                </td>
                <td className="px-4 py-2.5 text-end tabular-nums">{format.number(post.views)}</td>
                <td className="px-4 py-2.5 text-end tabular-nums">{format.number(post.orders)}</td>
                <td className="px-4 py-2.5 text-end tabular-nums">{post.orders ? money(post.revenueMinor, data.totals.currency) : "—"}</td>
                <td className="px-4 py-2.5 text-end tabular-nums">{post.conversion === null ? "—" : t("percent", { value: format.number(post.conversion) })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
