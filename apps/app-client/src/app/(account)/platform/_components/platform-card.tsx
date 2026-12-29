import Link from "next/link";
import {
  IconExternalLink as ExternalLink,
  IconChevronLeft as ChevronLeft,
  IconBrush,
} from "@easy-edu/icons";
import { useFormatter, useTranslations } from "next-intl";
import { cn } from "cn";

import { Badge, BadgeDot } from "@academyos/frontend-shared/components/ui/badge";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import type { Platform } from "@/lib/types/platforms";
import { builderHref, platformHref } from "@/lib/utils/platform-path";

import { PlatformCover, PlatformMark } from "./platform-cover";

export function PlatformCard({ platform }: { platform: Platform }) {
  const t = useTranslations("platforms");
  const format = useFormatter();
  const date = useDateFormat();

  const suspended = platform.status === "SUSPENDED";
  const hasTheme = Boolean(platform.theme?.themeName);
  const published = platform.theme?.lastPublishedAt;
  const stats = platform.stats;
  const currency = platform.settings?.currency;

  const status = suspended
    ? { variant: "warning" as const, label: t("suspended") }
    : hasTheme
      ? { variant: "success" as const, label: t("active") }
      : { variant: "warning" as const, label: t("needsTheme") };

  const cells = [
    { value: stats?.students ?? 0, label: t("statStudents") },
    { value: stats?.courses ?? 0, label: t("statCourses") },
    ...(stats?.revenue30dMinor != null
      ? [{
          value: stats.revenue30dMinor / 100,
          label: currency?.currencySymbol
            ? t("statRevenueIn", { symbol: currency.currencySymbol })
            : t("statRevenue"),
        }]
      : []),
  ];

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgba(3,27,65,0.04),0_14px_34px_-22px_rgba(3,27,65,0.35)] transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_1px_2px_rgba(3,27,65,0.04),0_22px_44px_-22px_rgba(3,27,65,0.45)]",
        suspended && "opacity-80",
      )}
    >
      <PlatformCover platform={platform} muted={suspended} />

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <PlatformMark platform={platform} className="size-11 rounded-xl text-lg shadow-sm ring-1 ring-border" />
          <div className="min-w-0 flex-1 space-y-0.5">
            <h2 className="truncate font-semibold tracking-tight">{platform.name}</h2>
            <a
              href={platform.url}
              target="_blank"
              rel="noreferrer"
              dir="ltr"
              className="relative z-10 inline-flex max-w-full items-center gap-1 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              <LtrText className="truncate">{platform.url.replace(/^https?:\/\//, "")}</LtrText>
              <ExternalLink className="size-3 shrink-0" />
            </a>
          </div>
          <Badge variant={status.variant} className="shrink-0 gap-1.5 self-start px-2.5 py-1">
            <BadgeDot />
            {status.label}
          </Badge>
        </div>

        <dl className={cn("grid gap-2", cells.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
          {cells.map((cell) => (
            <div key={cell.label} className="rounded-xl bg-muted/60 px-3 py-2.5">
              <dd className="text-base leading-tight font-bold tabular-nums">
                {format.number(cell.value, { notation: "compact", maximumFractionDigits: 1 })}
              </dd>
              <dt className="mt-0.5 truncate text-[11px] text-muted-foreground">{cell.label}</dt>
            </div>
          ))}
        </dl>

        <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <IconBrush className="size-3.5 shrink-0" />
          <span className="truncate">
            {hasTheme
              ? published
                ? t("publishedAt", { date: date.short(published) })
                : platform.theme?.themeName
              : t("needsThemeHint")}
          </span>
        </p>

        <div className="mt-auto flex gap-2">
          <span className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-colors group-hover:bg-primary/90">
            {t("enter")}
            <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-0.5 ltr:rotate-180 ltr:group-hover:translate-x-0.5" />
          </span>
          <Link
            href={builderHref(platform.subdomain)}
            aria-label={t("openBuilder")}
            title={t("openBuilder")}
            className="relative z-10 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <IconBrush className="size-[18px]" />
          </Link>
        </div>
      </div>

      <Link
        href={platformHref(platform.subdomain)}
        aria-label={`${t("enter")} — ${platform.name}`}
        className="absolute inset-0 rounded-[inherit] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      />
    </article>
  );
}
