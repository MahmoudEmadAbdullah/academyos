"use client";

import { useFormatter, useNow, useTranslations } from "next-intl";
import { IconArrowUp, IconClock, IconEdit, IconDots, IconExternalLink, IconPencil, IconStack2, IconStarFilled, type TablerIcon } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import type { InstalledTheme, Theme } from "@/lib/types/platforms";
import { notAfter } from "@academyos/frontend-shared/lib/utils/format";

import { DeviceShowcase, ThemeSwatch } from "./device-showcase";

export function LiveThemeHero({
  item,
  theme,
  host,
  copies,
  drafts,
  busy,
  onCustomize,
  onOpenSite,
  onUpgrade,
  onRename,
}: {
  item: InstalledTheme;
  theme: Theme | null;
  host: string;
  copies: number;
  drafts: number;
  busy: boolean;
  onCustomize: () => void;
  onOpenSite: () => void;
  onUpgrade: () => void;
  onRename: () => void;
}) {
  const t = useTranslations("theme");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });

  return (
    <section id="live" className="grid grid-cols-1 scroll-mt-24 overflow-hidden rounded-2xl border bg-gradient-to-br from-secondary/70 via-card to-card lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="flex flex-col gap-5 p-5 md:p-6">
        <div className="space-y-2">
          <p className="flex items-center gap-2 text-xs font-medium text-success">
            <span className="size-2 rounded-full bg-success" aria-hidden="true" />
            {t("hero.status")}
          </p>
          <div className="flex items-start justify-between gap-3">
            <h2 className="truncate text-2xl font-semibold tracking-tight">{item.name}</h2>
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={t("moreActions")}
                className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
              >
                <IconDots className="size-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-40">
                <DropdownMenuItem onClick={onRename}>
                  <IconPencil />
                  {t("renameCopy")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
            <span>{t("copyOf", { theme: item.themeName })}</span>
            <span aria-hidden="true">·</span>
            <span>
              {t("hero.version")}{" "}
              <span className="font-mono" dir="ltr">
                {item.semver}
              </span>
            </span>
            {theme && theme.ratingCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="flex items-center gap-1">
                  <IconStarFilled className="size-3.5 text-star" aria-hidden="true" />
                  <span className="font-medium tabular-nums text-foreground">{format.number(theme.ratingAverage, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
                  <span className="tabular-nums">({format.number(theme.ratingCount)})</span>
                </span>
              </>
            )}
          </p>
        </div>

        <ul className="divide-y overflow-hidden rounded-xl border bg-background/60">
          {item.hasDraft && (
            <li className="flex items-center gap-3 bg-warning/10 px-3.5 py-3">
              <IconEdit className="size-5 shrink-0 text-warning" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{t("hero.draftTitle")}</p>
                <p className="text-xs text-muted-foreground">{t("hero.draftHint")}</p>
              </div>
              <Button size="sm" className="bg-warning text-white hover:bg-warning/90" onClick={onCustomize}>
                {t("hero.review")}
              </Button>
            </li>
          )}
          {item.latestSemver && (
            <Row
              icon={IconArrowUp}
              tone="primary"
              title={t("hero.updateTitle")}
              hint={
                <span className="font-mono" dir="ltr">
                  {item.semver} → {item.latestSemver}
                </span>
              }
              action={
                <Button variant="outline" size="sm" disabled={busy} onClick={onUpgrade}>
                  {t("upgrade")}
                </Button>
              }
            />
          )}
          <Row icon={IconClock} title={t("hero.installed", { when: format.relativeTime(notAfter(item.createdAt, now), now) })} hint={t("hero.installedHint")} />
          <Row
            icon={IconStack2}
            title={t("hero.library", { count: copies })}
            hint={drafts > 0 ? t("hero.libraryDrafts", { count: drafts }) : t("hero.libraryHint")}
            action={
              copies > 0 ? (
                <Button variant="ghost" size="sm" nativeButton={false} render={<a href="#library" />}>
                  {t("hero.view")}
                </Button>
              ) : undefined
            }
          />
        </ul>

        <div className="mt-auto flex flex-wrap gap-2">
          <Button onClick={onCustomize}>
            <IconPencil />
            {t("hero.customize")}
          </Button>
          <Button variant="outline" onClick={onOpenSite}>
            <IconExternalLink />
            {t("hero.openSite")}
          </Button>
        </div>
      </div>

      <div className="flex items-center border-t bg-gradient-to-br from-primary/[0.07] to-transparent p-5 md:p-8 lg:order-first lg:border-e lg:border-t-0">
        <DeviceShowcase src={item.previewUrl} alt={item.name} host={host} className="w-full" fallback={<ThemeSwatch />} />
      </div>
    </section>
  );
}

function Row({ icon: Icon, title, hint, action, tone }: { icon: TablerIcon; title: string; hint: React.ReactNode; action?: React.ReactNode; tone?: "primary" }) {
  return (
    <li className="flex items-center gap-3 px-3.5 py-3">
      <Icon className={tone === "primary" ? "size-6 shrink-0 text-primary" : "size-5 shrink-0 text-icon"} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        <p className="truncate text-xs text-muted-foreground">{hint}</p>
      </div>
      {action}
    </li>
  );
}
