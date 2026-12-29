"use client";

import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconCheck, IconCopyPlus, IconDownload, IconPencil, IconSearch, IconStarFilled, IconTrendingUp } from "@easy-edu/icons";
import { cn } from "cn";

import { SafeImage } from "@academyos/frontend-shared/components/custom/safe-image";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import type { InstalledTheme, Theme } from "@/lib/types/platforms";

import { useActivateTheme, useThemes } from "../_hooks/use-platform-theme";
import { DeviceShowcase, ThemeSwatch } from "./device-showcase";
import { SectionHead, THEME_GRID } from "./section-head";
import { ThemeReviewsDialog } from "./theme-reviews-dialog";

const FILTERS = ["all", "library", "rated"] as const;
type Filter = (typeof FILTERS)[number];
const SORTS = ["installs", "rating", "name"] as const;
type Sort = (typeof SORTS)[number];

const colorsOf = (theme: Theme) => (theme.latestVersion?.designTokens as { colors?: Record<string, string> } | undefined)?.colors;

export function ThemeGallery({ installed, onCustomize }: { installed: InstalledTheme[]; onCustomize: (item: InstalledTheme) => void }) {
  const t = useTranslations("theme");
  const format = useFormatter();
  const themes = useThemes();
  const activate = useActivateTheme();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("installs");
  const [reviewing, setReviewing] = useState<Theme | null>(null);

  const all = useMemo(() => themes.data ?? [], [themes.data]);
  const copyOf = (theme: Theme) => installed.find((item) => item.themeKey === theme.key && item.isActive) ?? installed.find((item) => item.themeKey === theme.key) ?? null;

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const inLibrary = new Set(installed.map((item) => item.themeKey));
    return all
      .filter((theme) => !term || theme.name.toLowerCase().includes(term) || theme.key.toLowerCase().includes(term))
      .filter((theme) => (filter === "library" ? inLibrary.has(theme.key) : filter === "rated" ? theme.ratingCount > 0 : true))
      .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name, "ar") : sort === "rating" ? b.ratingAverage - a.ratingAverage || b.ratingCount - a.ratingCount : b.installsCount - a.installsCount));
  }, [all, installed, search, filter, sort]);

  const featured = useMemo(() => [...all].sort((a, b) => b.installsCount - a.installsCount)[0] ?? null, [all]);
  const totalInstalls = all.reduce((total, theme) => total + theme.installsCount, 0);
  const compact = (value: number) => format.number(value, { notation: "compact", maximumFractionDigits: 1 });
  const install = (theme: Theme) => activate.mutate({ theme: theme._id });
  const installing = (theme: Theme) => activate.isPending && activate.variables?.theme === theme._id;

  return (
    <section id="discover" className="scroll-mt-24 space-y-4">
      <SectionHead title={t("discover.title")} hint={t("discover.hint")} />

      {themes.isPending ? (
        <>
          <Skeleton className="h-64 rounded-2xl" />
          <div className={THEME_GRID}>
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className="h-72 rounded-xl" />
            ))}
          </div>
        </>
      ) : themes.isError ? (
        <p className="text-sm text-destructive">{t("loadError")}</p>
      ) : (
        <>
          <ul className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <li className="rounded-full border bg-card px-3 py-1">{t("discover.statThemes", { count: all.length })}</li>
            <li className="rounded-full border bg-card px-3 py-1">{t("discover.statInstalls", { count: totalInstalls, formatted: compact(totalInstalls) })}</li>
            <li className="rounded-full border bg-card px-3 py-1">{t("discover.statRated", { count: all.filter((theme) => theme.ratingCount > 0).length })}</li>
          </ul>

          {featured && (
            <Featured
              theme={featured}
              copy={copyOf(featured)}
              installing={installing(featured)}
              busy={activate.isPending}
              onInstall={() => install(featured)}
              onCustomize={onCustomize}
              onReviews={() => setReviewing(featured)}
            />
          )}

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-72">
              <IconSearch className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("searchStore")} aria-label={t("searchStore")} className="ps-9" />
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("discover.filterLabel")}>
              {FILTERS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={filter === option}
                  onClick={() => setFilter(option)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                    filter === option ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(`discover.filter.${option}`)}
                </button>
              ))}
            </div>
            <NativeSelect value={sort} aria-label={t("discover.sortLabel")} className="ms-auto w-44" onChange={(event) => setSort(event.target.value as Sort)}>
              {SORTS.map((option) => (
                <option key={option} value={option}>
                  {t(`discover.sort.${option}`)}
                </option>
              ))}
            </NativeSelect>
          </div>

          {visible.length === 0 ? (
            <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">{t("noStoreResults")}</p>
          ) : (
            <div className={THEME_GRID}>
              {visible.map((theme) => (
                <ThemeCard
                  key={theme._id}
                  theme={theme}
                  copy={copyOf(theme)}
                  installing={installing(theme)}
                  busy={activate.isPending}
                  onInstall={() => install(theme)}
                  onCustomize={onCustomize}
                  onReviews={() => setReviewing(theme)}
                />
              ))}
            </div>
          )}
          <div className="mx-auto w-full max-w-xs space-y-2 pt-2">
            <div
              className="h-1 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={all.length}
              aria-valuenow={visible.length}
              aria-label={t("discover.shown", { shown: visible.length, total: all.length })}
            >
              <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${all.length ? (visible.length / all.length) * 100 : 0}%` }} />
            </div>
            <p className="text-center text-xs text-muted-foreground">{t("discover.shown", { shown: visible.length, total: all.length })}</p>
          </div>
        </>
      )}

      <ThemeReviewsDialog theme={reviewing} onClose={() => setReviewing(null)} />
    </section>
  );
}

type CardProps = {
  theme: Theme;
  copy: InstalledTheme | null;
  installing: boolean;
  busy: boolean;
  onInstall: () => void;
  onCustomize: (item: InstalledTheme) => void;
  onReviews: () => void;
};

function Meta({ theme, onReviews, className }: { theme: Theme; onReviews: () => void; className?: string }) {
  const t = useTranslations("theme");
  const format = useFormatter();
  return (
    <button
      type="button"
      onClick={onReviews}
      aria-label={t("reviews.open", { name: theme.name })}
      className={cn("flex items-center gap-4 rounded-lg text-xs outline-none transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50", className)}
    >
      <span className="flex items-center gap-1.5">
        <IconStarFilled className={theme.ratingCount ? "size-4 text-star" : "size-4 opacity-40"} aria-hidden="true" />
        {theme.ratingCount ? (
          <>
            <span className="font-semibold tabular-nums">{format.number(theme.ratingAverage, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
            <span className="tabular-nums opacity-70">({format.number(theme.ratingCount)})</span>
          </>
        ) : (
          <span className="opacity-70">{t("reviews.none")}</span>
        )}
      </span>
      <span className="flex items-center gap-1.5 opacity-80">
        <IconDownload className="size-4" aria-hidden="true" />
        {t("reviews.installs", { count: theme.installsCount, formatted: format.number(theme.installsCount, { notation: "compact", maximumFractionDigits: 1 }) })}
      </span>
    </button>
  );
}

function Featured({ theme, copy, installing, busy, onInstall, onCustomize, onReviews }: CardProps) {
  const t = useTranslations("theme");
  const colors = colorsOf(theme);
  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary/75 text-primary-foreground lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="flex flex-col gap-4 p-6 md:p-8">
        <p className="flex items-center gap-2 text-xs font-medium opacity-85">
          <IconTrendingUp className="size-4" aria-hidden="true" />
          {t("discover.featured")}
        </p>
        <div className="space-y-2">
          <h3 className="text-3xl font-semibold tracking-tight">{theme.name}</h3>
          {theme.description && <p className="max-w-md text-sm leading-relaxed opacity-85">{theme.description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Meta theme={theme} onReviews={onReviews} className="text-sm" />
          {theme.latestVersion && (
            <span className="font-mono text-xs opacity-75" dir="ltr">
              {theme.latestVersion.semver}
            </span>
          )}
        </div>
        <div className="mt-auto flex flex-wrap gap-2 pt-2">
          {copy ? (
            <Button variant="secondary" onClick={() => onCustomize(copy)}>
              <IconPencil />
              {t("customize")}
            </Button>
          ) : (
            <Button variant="secondary" disabled={busy} onClick={onInstall}>
              {installing ? <Spinner /> : <IconDownload />}
              {installing ? t("installing") : t("installNew")}
            </Button>
          )}
        </div>
      </div>
      <div className="flex items-end px-6 pt-2 md:px-10 lg:pt-8">
        <DeviceShowcase
          src={theme.previewUrl}
          alt={theme.name}
          host={t("discover.previewHost")}
          className="-mb-[12%] w-full text-foreground"
          fallback={<ThemeSwatch surface={colors?.surface} primary={colors?.primary} />}
        />
      </div>
    </div>
  );
}

function ThemeCard({ theme, copy, installing, busy, onInstall, onCustomize, onReviews }: CardProps) {
  const t = useTranslations("theme");
  const colors = colorsOf(theme);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md">
      <div className="relative border-b">
        <SafeImage
          src={theme.previewUrl}
          alt={theme.name}
          className="group/preview aspect-[16/10] w-full overflow-hidden"
          imgClassName="size-full object-cover object-top transition-[object-position] duration-[6000ms] ease-in-out group-hover/preview:object-bottom motion-reduce:transition-none"
          fallback={<ThemeSwatch surface={colors?.surface} primary={colors?.primary} />}
        />
        {copy && (
          <span className="absolute start-2.5 top-2.5 flex items-center gap-1 rounded-full bg-success px-2.5 py-0.5 text-[0.6875rem] font-medium text-white shadow-sm">
            <IconCheck className="size-3.5" aria-hidden="true" />
            {t(copy.isActive ? "liveNow" : "discover.inLibrary")}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate font-semibold tracking-tight">{theme.name}</h3>
            {theme.latestVersion && (
              <span className="shrink-0 font-mono text-xs text-muted-foreground" dir="ltr">
                {theme.latestVersion.semver}
              </span>
            )}
          </div>
          {theme.description && <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{theme.description}</p>}
        </div>

        <Meta theme={theme} onReviews={onReviews} className="text-muted-foreground" />

        <div className="mt-auto flex gap-2">
          {copy ? (
            <>
              <Button variant="outline" size="sm" disabled={busy} onClick={onInstall} className="flex-1">
                {installing ? <Spinner className="size-3.5" /> : <IconCopyPlus className="size-3.5" />}
                {t("discover.newCopy")}
              </Button>
              <Button size="sm" onClick={() => onCustomize(copy)} className="flex-1">
                <IconPencil className="size-3.5" />
                {t("customize")}
              </Button>
            </>
          ) : (
            <Button size="sm" disabled={busy} onClick={onInstall} className="w-full">
              {installing ? <Spinner className="size-3.5" /> : <IconDownload className="size-3.5" />}
              {installing ? t("installing") : t("installNew")}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
