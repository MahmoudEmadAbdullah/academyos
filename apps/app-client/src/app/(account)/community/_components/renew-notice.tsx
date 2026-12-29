"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconLock } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { HOME_ROUTE } from "@/lib/constants/auth.constant";
import { platformHref } from "@/lib/utils/platform-path";

import type { CommunityHome } from "../_hooks/use-community";
import { COMMUNITY_ROUTE } from "./community-meta";

export function RenewNotice({ home, compact }: { home: CommunityHome; compact?: boolean }) {
  const t = useTranslations("community.renew");
  const platform = home.me.platforms[0];
  const open = home.categories.find((row) => row.openToInactive);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/[0.06] to-transparent px-4 py-3.5">
      <IconLock className="size-6 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{t("title")}</p>
        {!compact && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{t("hint")}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {open && !compact && (
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href={`${COMMUNITY_ROUTE}/new?category=${open.key}`} />}>
            {t("ask")}
          </Button>
        )}
        <Button size="sm" nativeButton={false} render={<Link href={platform ? platformHref(platform.subdomain, "/billing") : HOME_ROUTE} />}>
          {t("renew")}
        </Button>
      </div>
    </div>
  );
}
