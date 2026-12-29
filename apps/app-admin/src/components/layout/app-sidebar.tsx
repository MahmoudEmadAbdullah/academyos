"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { PreviewCard } from "@base-ui/react/preview-card";
import { IconChevronDown } from "@easy-edu/icons";
import { cn } from "cn";

import { useAdmin } from "@/components/providers/components/admin.provider";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { useNavCounts } from "@/hooks/core/use-nav-counts";
import { ADMIN_NAV, type NavCounts, type NavItem, type NavLeaf } from "@/lib/constants/navigation.constant";

import { NavBadge } from "./nav-badge";

export function AppSidebar() {
  const locale = useLocale();
  const pathname = usePathname();
  const { can } = useAdmin();
  const { isMobile, setOpenMobile } = useSidebar();
  const counts = useNavCounts();

  const closeOnMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  const side = locale === "ar" ? "right" : "left";
  const borderFix = side === "right" ? "border-s-0 border-e" : undefined;

  const allowed = (leaf: Pick<NavLeaf, "scope">) => !leaf.scope || can(leaf.scope);
  const items = ADMIN_NAV.map((item) => (item.children ? { ...item, children: item.children.filter(allowed) } : item)).filter(
    (item) => (item.children ? item.children.length > 0 : allowed(item)),
  );

  return (
    <Sidebar
      side={side}
      collapsible="icon"
      variant="sidebar"
      className={cn(borderFix, "top-(--header-height)! h-[calc(100svh-var(--header-height))]!")}
    >
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu className="gap-1">
            {items.map((item) => (
              <NavEntry key={item.labelKey} item={item} pathname={pathname} counts={counts} onNavigate={closeOnMobile} />
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  );
}

const HIDE_ON_RAIL = "group-data-[collapsible=icon]:hidden";
const ITEM_SIZE = cn(
  "h-auto gap-2.5 py-2",
  "group-data-[collapsible=icon]:size-9!",
  "group-data-[collapsible=icon]:justify-center",
  "group-data-[collapsible=icon]:p-0!",
);

const isOn = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function RailFlyout({
  item,
  label,
  links,
  pathname,
  inside,
  total,
  counts,
}: {
  item: NavItem;
  label: string;
  links: NavLeaf[];
  pathname: string;
  inside: boolean;
  total: number;
  counts: NavCounts;
}) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <SidebarMenuItem>
      <PreviewCard.Root open={open} onOpenChange={setOpen}>
        <SidebarMenuButton
          isActive={inside}
          aria-label={label}
          onClick={close}
          className={ITEM_SIZE}
          render={<PreviewCard.Trigger delay={80} closeDelay={120} render={<Link href={links[0].href} />} />}
        >
          <NavBadge icon={item.icon} active={inside} />
          {Boolean(total) && <span className="absolute end-1 top-1 size-2 rounded-full bg-warning ring-2 ring-sidebar" />}
        </SidebarMenuButton>

        <PreviewCard.Portal>
          <PreviewCard.Positioner side="inline-end" align="start" sideOffset={10} alignOffset={-8} className="isolate z-50">
            <PreviewCard.Popup
              data-slot="nav-flyout"
              className="w-56 origin-(--transform-origin) rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
            >
              <p className="px-2.5 pt-2 pb-2.5 text-sm font-semibold">{label}</p>
              <nav aria-label={label} className="flex flex-col gap-0.5 border-t pt-1.5">
                {links.map((child) => {
                  const active = isOn(pathname, child.href);
                  return (
                    <Link
                      key={child.href}
                      href={child.href}
                      onClick={close}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[0.8rem] outline-none transition-colors focus-visible:bg-accent",
                        active ? "bg-sidebar-accent font-medium text-sidebar-primary" : "text-foreground/80 hover:bg-accent hover:text-foreground",
                      )}
                    >
                      <span className={cn("size-1.5 shrink-0 rounded-full", active ? "bg-sidebar-primary" : "bg-current opacity-40")} aria-hidden="true" />
                      <span className="truncate">{t(child.labelKey)}</span>
                      <CountPill value={child.count ? counts[child.count] : undefined} />
                    </Link>
                  );
                })}
              </nav>
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      </PreviewCard.Root>
    </SidebarMenuItem>
  );
}

function CountPill({ value, className }: { value?: number; className?: string }) {
  if (!value) return null;
  return (
    <span
      className={cn(
        "ms-auto grid h-4.5 min-w-4.5 place-items-center rounded-full bg-warning px-1 text-[0.625rem] font-semibold tabular-nums text-white",
        className,
      )}
    >
      {value > 99 ? "99+" : value}
    </span>
  );
}

function NavEntry({
  item,
  pathname,
  counts,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  counts: NavCounts;
  onNavigate: () => void;
}) {
  const t = useTranslations("nav");
  const { state, isMobile } = useSidebar();
  const label = t(item.labelKey);
  const children = item.children ?? [];
  const inside = item.children ? children.some((child) => isOn(pathname, child.href)) : isOn(pathname, item.href);

  const [toggle, setToggle] = useState<{ open: boolean; at: string } | null>(null);
  const open = toggle?.at === pathname ? toggle.open : inside;
  const total = children.reduce((sum, child) => sum + (child.count ? (counts[child.count] ?? 0) : 0), 0);

  if (!item.children) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          isActive={inside}
          tooltip={label}
          onClick={onNavigate}
          className={cn(ITEM_SIZE, "data-active:bg-sidebar-accent data-active:font-semibold data-active:text-sidebar-primary")}
          render={<Link href={item.href} />}
        >
          <NavBadge icon={item.icon} active={inside} />
          <span className={HIDE_ON_RAIL}>{label}</span>
          <CountPill value={item.count ? counts[item.count] : undefined} className={HIDE_ON_RAIL} />
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  const rail = state === "collapsed" && !isMobile;
  if (rail) return <RailFlyout item={item} label={label} links={children} pathname={pathname} inside={inside} total={total} counts={counts} />;

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        aria-expanded={open}
        onClick={() => setToggle({ open: !open, at: pathname })}
        className={cn(ITEM_SIZE, inside && "font-semibold text-sidebar-primary")}
      >
        <NavBadge icon={item.icon} active={inside} />
        <span>{label}</span>
        {!open && <CountPill value={total} />}
        <IconChevronDown
          className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open ? "" : "-rotate-90 rtl:rotate-90", (open || !total) && "ms-auto")}
          aria-hidden="true"
        />
      </SidebarMenuButton>

      {open && (
        <ul className="ms-5 mt-1 space-y-0.5 border-s border-sidebar-border ps-2">
          {children.map((child) => {
            const active = isOn(pathname, child.href);
            return (
              <li key={child.href}>
                <Link
                  href={child.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[0.8rem] outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                    active
                      ? "bg-sidebar-accent font-medium text-sidebar-primary"
                      : "text-sidebar-foreground/65 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                  )}
                >
                  <span className={cn("size-1.5 shrink-0 rounded-full", active ? "bg-sidebar-primary" : "bg-current opacity-40")} aria-hidden="true" />
                  <span className="truncate">{t(child.labelKey)}</span>
                  <CountPill value={child.count ? counts[child.count] : undefined} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </SidebarMenuItem>
  );
}
