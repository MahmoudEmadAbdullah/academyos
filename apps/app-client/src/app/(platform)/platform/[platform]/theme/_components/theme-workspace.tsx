"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconLayoutGrid, IconList } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import type { InstalledTheme } from "@/lib/types/platforms";
import { useThemes } from "../_hooks/use-platform-theme";
import {
  useDeletePlatformTheme,
  useInstalledThemes,
  usePublishPlatformTheme,
  useRenamePlatformTheme,
  useUpgradePlatformTheme,
} from "../_hooks/use-theme-library";
import { builderHref } from "@/lib/utils/platform-path";
import { InstalledThemeCard } from "./installed-theme-card";
import { type CopyActions, LibraryList } from "./library-list";
import { LiveThemeHero } from "./live-theme-hero";
import { RenameCopyDialog } from "./rename-copy-dialog";
import { ThemeGallery } from "./theme-gallery";
import { SectionHead, THEME_GRID } from "./section-head";

function liveSiteUrl(base: string): string {
  const url = new URL(base);
  url.searchParams.set("preview", "exit");
  return url.toString();
}

export function ThemeWorkspace() {
  const t = useTranslations("theme");
  const router = useRouter();
  const { platform } = usePlatform();

  const library = useInstalledThemes();
  const gallery = useThemes();
  const publish = usePublishPlatformTheme();
  const rename = useRenamePlatformTheme();
  const remove = useDeletePlatformTheme();
  const upgrade = useUpgradePlatformTheme();
  const confirm = useConfirm();
  const [layout, setLayout] = useState<"list" | "grid">("list");
  const [renaming, setRenaming] = useState<InstalledTheme | null>(null);

  const openBuilder = (platformThemeId: string) =>
    router.push(`${builderHref(platform.subdomain)}?copy=${platformThemeId}`);

  const openPreview = (platformThemeId: string, live: boolean) => {
    if (live) window.open(liveSiteUrl(platform.url), "_blank", "noopener");
    else openBuilder(platformThemeId);
  };

  if (library.isPending) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-9 w-80 rounded-full" />
        <Skeleton className="h-80 rounded-2xl" />
        <div className={THEME_GRID}>
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-64 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (library.isError) {
    return <p className="text-sm text-destructive">{t("loadError")}</p>;
  }

  const installed = library.data ?? [];
  const live = installed.find((item) => item.isActive) ?? null;
  const copies = installed.filter((item) => !item.isActive);
  const busy = publish.isPending || remove.isPending || upgrade.isPending;
  const themes = gallery.data ?? [];
  const host = platform.url.replace(/^https?:\/\//, "").replace(/\/$/, "");

  const upgradeCopy = async (item: InstalledTheme) => {
    const ok = await confirm({ title: t("upgrade"), description: t("upgradeConfirm"), confirmLabel: t("upgrade") });
    if (ok) upgrade.mutate(item._id);
  };

  const actions: CopyActions = {
    busy,
    onCustomize: (item) => openBuilder(item._id),
    onPreview: (item) => openPreview(item._id, item.isActive),
    onPublish: async (item) => {
      const ok = await confirm({ title: t("publish"), description: t("publishCopyConfirm"), confirmLabel: t("publish") });
      if (ok) publish.mutate(item._id);
    },
    onUpgrade: upgradeCopy,
    onRename: setRenaming,
    onDelete: async (item) => {
      const ok = await confirm({ title: t("remove"), description: t("deleteCopyConfirm"), confirmLabel: t("remove"), destructive: true });
      if (ok) remove.mutate(item._id);
    },
  };

  const jumps = [
    { href: "#live", label: t("jump.live"), count: null },
    { href: "#library", label: t("jump.library"), count: copies.length },
    { href: "#discover", label: t("jump.discover"), count: themes.length },
  ];

  return (
    <div className="space-y-5">
      <nav aria-label={t("jump.label")} className="flex flex-wrap gap-2">
        {jumps.map((jump, index) => (
          <a
            key={jump.href}
            href={jump.href}
            className={cn(
              "flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
              index === 0 ? "border-primary/30 bg-primary/10 text-primary" : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {jump.label}
            {jump.count !== null && <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{jump.count}</span>}
          </a>
        ))}
      </nav>

      {live ? (
        <LiveThemeHero
          item={live}
          theme={themes.find((theme) => theme.key === live.themeKey) ?? null}
          host={host}
          copies={copies.length}
          drafts={copies.filter((item) => item.hasDraft).length}
          busy={busy}
          onCustomize={() => openBuilder(live._id)}
          onOpenSite={() => openPreview(live._id, true)}
          onUpgrade={() => upgradeCopy(live)}
          onRename={() => setRenaming(live)}
        />
      ) : (
        <Alert id="live" className="scroll-mt-24">
          <AlertDescription className="space-y-1">
            <p className="font-medium">{t("noActiveTheme")}</p>
            <p>{t("noActiveThemeHint")}</p>
          </AlertDescription>
        </Alert>
      )}

      <section id="library" className="scroll-mt-24 space-y-4">
        <SectionHead
          title={t("library.title")}
          hint={t("library.hint")}
          action={
            copies.length > 0 ? (
              <div className="flex gap-1 rounded-lg border bg-card p-1" role="group" aria-label={t("library.layout")}>
                {(["list", "grid"] as const).map((option) => {
                  const Icon = option === "list" ? IconList : IconLayoutGrid;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={layout === option}
                      aria-label={t(`library.${option}`)}
                      title={t(`library.${option}`)}
                      onClick={() => setLayout(option)}
                      className={cn(
                        "grid size-7 place-items-center rounded-md outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                        layout === option ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            ) : undefined
          }
        />

        {copies.length === 0 ? (
          <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{t("noCopies")}</p>
        ) : layout === "list" ? (
          <LibraryList items={copies} actions={actions} />
        ) : (
          <div className={THEME_GRID}>
            {copies.map((item) => (
              <InstalledThemeCard
                key={item._id}
                item={item}
                variant="copy"
                busy={busy}
                onCustomize={() => actions.onCustomize(item)}
                onPreview={() => actions.onPreview(item)}
                onPublish={() => actions.onPublish(item)}
                onRename={(name) => rename.mutate({ id: item._id, name })}
                onDelete={() => actions.onDelete(item)}
                onUpgrade={() => actions.onUpgrade(item)}
              />
            ))}
          </div>
        )}
      </section>

      <ThemeGallery installed={installed} onCustomize={(item) => openBuilder(item._id)} />

      <RenameCopyDialog target={renaming} onClose={() => setRenaming(null)} onRename={(id, name) => rename.mutate({ id, name })} />
    </div>
  );
}
