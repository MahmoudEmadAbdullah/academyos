"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { kashida } from "@/lib/utils/kashida";
import { platformHref } from "@/lib/utils/platform-path";

import { AppLogo } from "@/app/(platform)/platform/[platform]/apps/_components/app-logo";
import { useAppsCatalog } from "@/app/(platform)/platform/[platform]/apps/_hooks/use-apps-catalog";

export function InstalledAppsNav({
  enabled,
  subdomain,
  pathname,
  itemSize,
  hideOnRail,
  onNavigate,
}: {
  enabled: boolean;
  subdomain: string;
  pathname: string;
  itemSize: string;
  hideOnRail: string;
  onNavigate: () => void;
}) {
  const t = useTranslations("nav.appsNav");
  const { installed, isPending } = useAppsCatalog({ enabled });

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{t("installed")}</SidebarGroupLabel>
      <SidebarMenu>
        {isPending ? (
          ["64%", "48%", "56%"].map((width) => (
            <SidebarMenuItem key={width} className="flex h-9 items-center gap-2.5 px-2">
              <Skeleton className="size-[26px] shrink-0 rounded-lg" />
              <Skeleton className={cn("h-3.5", hideOnRail)} style={{ width }} />
            </SidebarMenuItem>
          ))
        ) : installed.length === 0 ? (
          <li className={cn("px-2 py-1.5 text-xs text-muted-foreground", hideOnRail)}>{t("noneInstalled")}</li>
        ) : (
          installed.map((entry) => {
            const url = platformHref(subdomain, entry.manageHref);
            const isActive = entry.payment
              ? entry.installationIds.some((id) => pathname === platformHref(subdomain, `/apps/payments/${id}`))
              : pathname === url || pathname.startsWith(`${url}/`);
            return (
              <SidebarMenuItem key={entry.id}>
                <SidebarMenuButton
                  isActive={isActive}
                  onClick={onNavigate}
                  className={cn(itemSize, "data-active:shadow-[inset_2px_0_0_var(--sidebar-primary)] group-data-[collapsible=icon]:shadow-none!")}
                  render={<Link href={url} />}
                >
                  <span className="relative flex size-[26px] shrink-0 items-center justify-center">
                    <AppLogo logo={entry.logo} size="sm" className="size-[26px] rounded-lg text-[10px]" />
                    {entry.state === "broken" && (
                      <span aria-hidden className="absolute -end-0.5 -top-0.5 size-2 rounded-full bg-destructive ring-2 ring-sidebar" />
                    )}
                  </span>
                  <span className={cn("truncate", hideOnRail)}>{kashida(entry.name)}</span>
                  <span className="hidden w-full truncate text-center text-[11px] leading-4 font-medium group-data-[collapsible=icon]:block">
                    {entry.name}
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })
        )}
      </SidebarMenu>
    </SidebarGroup>
  );
}
