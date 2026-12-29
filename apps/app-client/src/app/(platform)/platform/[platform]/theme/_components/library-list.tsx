"use client";

import { useFormatter, useNow, useTranslations } from "next-intl";
import { IconArrowUp, IconDots, IconEye, IconPencil, IconTrash, IconUpload } from "@easy-edu/icons";

import { SafeImage } from "@academyos/frontend-shared/components/custom/safe-image";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import type { InstalledTheme } from "@/lib/types/platforms";
import { notAfter } from "@academyos/frontend-shared/lib/utils/format";

export type CopyActions = {
  busy: boolean;
  onCustomize: (item: InstalledTheme) => void;
  onPreview: (item: InstalledTheme) => void;
  onPublish: (item: InstalledTheme) => void;
  onUpgrade: (item: InstalledTheme) => void;
  onRename: (item: InstalledTheme) => void;
  onDelete: (item: InstalledTheme) => void;
};

export function LibraryList({ items, actions }: { items: InstalledTheme[]; actions: CopyActions }) {
  const t = useTranslations("theme");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div className="hidden grid-cols-[minmax(0,1fr)_14rem_9rem_auto] gap-4 border-b bg-muted/40 px-5 py-2.5 text-xs font-medium text-muted-foreground md:grid" aria-hidden="true">
        <span>{t("library.colTheme")}</span>
        <span>{t("library.colState")}</span>
        <span>{t("library.colInstalled")}</span>
        <span className="w-32" />
      </div>
      <ul className="divide-y">
        {items.map((item) => (
          <li key={item._id} className="grid grid-cols-1 items-center gap-x-4 gap-y-3 px-5 py-3.5 md:grid-cols-[minmax(0,1fr)_14rem_9rem_auto]">
            <div className="flex min-w-0 items-center gap-3.5">
              <SafeImage
                src={item.previewUrl}
                alt=""
                className="group/preview aspect-[16/10] w-20 shrink-0 rounded-lg border bg-gradient-to-br from-primary/15 to-primary/5"
                imgClassName="size-full object-cover object-top transition-[object-position] duration-[6000ms] ease-in-out group-hover/preview:object-bottom motion-reduce:transition-none"
                fallback={<span className="text-lg font-bold text-primary/40">{item.themeName.charAt(0)}</span>}
              />
              <div className="min-w-0">
                <p className="truncate font-medium">{item.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {t("copyOf", { theme: item.themeName })} ·{" "}
                  <span className="font-mono" dir="ltr">
                    {item.semver}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {item.hasDraft ? <Badge variant="warning">{t("draftState")}</Badge> : <Badge variant="muted">{t("notLiveState")}</Badge>}
              {item.latestSemver && (
                <button
                  type="button"
                  disabled={actions.busy}
                  onClick={() => actions.onUpgrade(item)}
                  className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary outline-none transition-colors hover:bg-primary/15 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                >
                  <IconArrowUp className="size-3.5" aria-hidden="true" />
                  {t("updateBadge", { version: item.latestSemver })}
                </button>
              )}
            </div>

            <span className="text-sm text-muted-foreground">{format.relativeTime(notAfter(item.createdAt, now), now)}</span>

            <div className="flex items-center justify-end gap-1.5">
              <Button variant="outline" size="sm" onClick={() => actions.onCustomize(item)}>
                <IconPencil />
                {t("customize")}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={`${t("moreActions")} — ${item.name}`}
                  className="grid size-8 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
                >
                  <IconDots className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-44">
                  <DropdownMenuItem onClick={() => actions.onPreview(item)}>
                    <IconEye />
                    {t("previewCopy")}
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={actions.busy} onClick={() => actions.onPublish(item)}>
                    <IconUpload />
                    {t("publishCopy")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => actions.onRename(item)}>
                    <IconPencil />
                    {t("renameCopy")}
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" disabled={actions.busy} onClick={() => actions.onDelete(item)}>
                    <IconTrash />
                    {t("deleteCopy")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
