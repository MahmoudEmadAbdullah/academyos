"use client";

import { useTranslations } from "next-intl";
import { IconHome, IconTag } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";

import type { FaqPage } from "../_hooks/use-faq";

const ICONS = { home: IconHome, pricing: IconTag } as const;

export function PageBadges({ pages }: { pages: FaqPage[] }) {
  const t = useTranslations("faq.page");
  return (
    <div className="flex flex-wrap gap-1.5">
      {pages.map((page) => {
        const Icon = ICONS[page];
        return (
          <Badge key={page} variant={page === "home" ? "default" : "muted"}>
            {Icon && <Icon aria-hidden="true" />}
            {t(page)}
          </Badge>
        );
      })}
    </div>
  );
}
