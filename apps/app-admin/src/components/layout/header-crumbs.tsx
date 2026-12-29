"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconChevronLeft } from "@easy-edu/icons";

import { ADMIN_PAGES } from "@/lib/constants/navigation.constant";

export function HeaderCrumbs() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const page = ADMIN_PAGES.find((entry) => pathname === entry.href || pathname.startsWith(`${entry.href}/`));

  if (!page?.sectionKey) return null;

  return (
    <nav aria-label={t("breadcrumb")} className="hidden items-center gap-2 border-s ps-3 text-sm lg:flex">
      <span className="text-muted-foreground">{t(page.sectionKey)}</span>
      <IconChevronLeft className="size-3.5 text-muted-foreground ltr:rotate-180" aria-hidden="true" />
      <span className="font-medium text-primary">{t(page.labelKey)}</span>
    </nav>
  );
}
