"use client";

import { useTranslations } from "next-intl";
import { IconMenu2 } from "@easy-edu/icons";

import { useSidebar } from "@/components/ui/sidebar";

export function SidebarToggle() {
  const t = useTranslations("header");
  const { toggleSidebar, open, openMobile, isMobile } = useSidebar();

  return (
    <button
      type="button"
      onClick={toggleSidebar}
      aria-label={t("toggleSidebar")}
      aria-expanded={isMobile ? openMobile : open}
      className="grid size-9 shrink-0 place-items-center rounded-lg border border-sidebar-border bg-background text-primary outline-none transition-colors hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <IconMenu2 className="size-5" />
    </button>
  );
}
