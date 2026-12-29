"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconListDetails, IconPlus } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { useMenus, useMenuTargets, type Menu } from "../_hooks/use-menus";
import { MenuEditor } from "./menu-editor";

export function MenusView() {
  const t = useTranslations("menus");
  const { can } = usePlatform();
  const menus = useMenus();
  const targets = useMenuTargets();
  const [selected, setSelected] = useState<string | "new" | null>(null);
  const editable = can("PLATFORM_THEME_WRITE");

  if (menus.isPending) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_1fr]">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (menus.error || !menus.data) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={() => menus.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const list = menus.data;
  const current: Menu | null = selected === "new" ? null : (list.find((menu) => menu._id === selected) ?? list[0] ?? null);
  const creating = selected === "new" || (!current && editable);

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[280px_1fr]">
      <aside className="space-y-2 rounded-xl border bg-card p-2">
        {list.map((menu) => {
          const count = menu.items.reduce((total, item) => total + 1 + (item.children?.length ?? 0), 0);
          const active = !creating && menu._id === current?._id;
          return (
            <button
              key={menu._id}
              type="button"
              onClick={() => setSelected(menu._id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start transition-colors",
                active ? "bg-primary/10 text-primary" : "hover:bg-muted",
              )}
            >
              <IconListDetails className={cn("size-6 shrink-0 transition-colors", active ? "text-primary" : "text-icon")} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{menu.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  <span dir="ltr">{menu.handle}</span> · {t("links", { count })}
                </span>
              </span>
            </button>
          );
        })}
        {editable && (
          <Button variant="ghost" className="w-full border border-dashed" onClick={() => setSelected("new")}>
            <IconPlus data-icon="inline-start" />
            {t("newMenu")}
          </Button>
        )}
      </aside>

      {editable ? (
        <MenuEditor
          key={creating ? "new" : current?._id}
          menu={creating ? null : current}
          targets={targets.data}
          onSaved={(menu) => setSelected(menu._id)}
          onDeleted={() => setSelected(null)}
        />
      ) : (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">{t("readOnly")}</p>
      )}
    </div>
  );
}
