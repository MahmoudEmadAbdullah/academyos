"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconCheck, IconExternalLink, IconListDetails } from "@easy-edu/icons";
import { cn } from "cn";

import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { usePickerMenus } from "../../_hooks/use-pickers";

export function MenuPickerDialog({
  open,
  value,
  onClose,
  onPick,
}: {
  open: boolean;
  value: string | null;
  onClose: () => void;
  onPick: (handle: string) => void;
}) {
  const t = useTranslations("theme.picker");
  const { subdomain } = usePlatform();
  const menus = usePickerMenus(open);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle className="text-lg">{t("menusTitle")}</DialogTitle>
        </DialogHeader>

        <div className="max-h-[56vh] overflow-y-auto p-3">
          {menus.isPending ? (
            <div className="space-y-2 p-2">
              {Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} className="h-14 rounded-xl" />
              ))}
            </div>
          ) : (
            <ul className="space-y-1">
              {(menus.data ?? []).map((menu) => {
                const count = menu.items.reduce((total, item) => total + 1 + item.children.length, 0);
                const active = menu.handle === value;
                return (
                  <li key={menu._id}>
                    <button
                      type="button"
                      onClick={() => onPick(menu.handle)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-start transition-colors",
                        active ? "bg-primary/[0.06] ring-1 ring-primary/25" : "hover:bg-muted/60",
                      )}
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <IconListDetails className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{menu.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          <span dir="ltr">{menu.handle}</span> · {t("menuItems", { count })}
                        </span>
                      </span>
                      {active && <IconCheck className="size-4 text-primary" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <DialogFooter className="items-center border-t px-6 py-4 sm:justify-between">
          <p className="text-xs text-muted-foreground">{t("menusHint")}</p>
          <Link
            href={platformHref(subdomain, "/theme/menus")}
            target="_blank"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            {t("manageMenus")}
            <IconExternalLink className="size-3.5" />
          </Link>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
