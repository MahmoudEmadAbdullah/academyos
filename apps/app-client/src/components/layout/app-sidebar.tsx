"use client";

import Link from "next/link";
import { cn } from "cn";

import { kashida } from "@/lib/utils/kashida";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type RefObject } from "react";
import { PreviewCard } from "@base-ui/react/preview-card";
import { type TablerIcon, IconApps, IconArrowLeft, IconArrowRight, IconChevronDown, IconLayoutList, IconX } from "@easy-edu/icons";

import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";

import { InstalledAppsNav } from "./installed-apps-nav";
import { NavBadge } from "./nav-badge";
import { usePlatform } from "@/components/providers/components/platform.provider";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  APPS_NAV,
  type NavItem,
  PLATFORM_NAV,
  SETTINGS_ITEM,
  SETTINGS_NAV,
  navOwner,
  visibleNav,
} from "@/lib/constants/navigation.constant";
import { platformHref } from "@/lib/utils/platform-path";
import { useNavCounts as useNavCountsQuery } from "@/hooks/platforms/use-nav-alerts";

export function AppSidebar() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const { subdomain, can, platform, scoped } = usePlatform();
  const { isMobile, setOpenMobile, state } = useSidebar();
  const tHeader = useTranslations("header");

  const closeOnMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  const side = locale === "ar" ? "right" : "left";

  const borderFix = side === "right" ? "border-s-0 border-e" : undefined;

  const hideOnRail = "group-data-[collapsible=icon]:hidden";
  const itemSize = cn(
    "h-auto gap-2.5 py-1.5",
    "group-data-[collapsible=icon]:h-auto! group-data-[collapsible=icon]:w-full!",
    "group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-1",
    "group-data-[collapsible=icon]:px-1! group-data-[collapsible=icon]:py-2!",
  );

  const settingsUrl = platformHref(subdomain, SETTINGS_ITEM.href);
  const inSettings = pathname === settingsUrl || pathname.startsWith(`${settingsUrl}/`);
  const rail = state === "collapsed" && !isMobile;
  const settingsMode = inSettings && !rail;

  const counts = useNavCounts();
  const platformNav = visibleNav(PLATFORM_NAV, can, scoped);
  const settingsNav = visibleNav(SETTINGS_NAV, can, scoped);
  const appsNav = APPS_NAV.map((category) => ({ ...category, items: visibleNav(category.items, can, scoped) })).filter(
    (category) => category.items.length > 0,
  );
  const owner = navOwner(
    [...platformNav, ...settingsNav, ...appsNav.flatMap((category) => category.items)],
    pathname,
    (href) => platformHref(subdomain, href),
  );
  const linkProps = { subdomain, pathname, owner, itemSize, hideOnRail, onNavigate: closeOnMobile, counts };

  const apps = appsNav.flatMap((category) => category.items).filter((item) => !item.soon);
  const onApps = apps.some((item) => {
    const url = platformHref(subdomain, item.href);
    return pathname === url || pathname.startsWith(`${url}/`);
  });
  const [tabChoice, setTabChoice] = useState<{ apps: boolean; at: string } | null>(null);
  const showApps = apps.length > 0 && (tabChoice?.at === pathname ? tabChoice.apps : onApps);

  const contentRef = useRef<HTMLDivElement>(null);

  return (
    <Sidebar
      side={side}
      collapsible="icon"
      variant="sidebar"
      className={cn(
        borderFix,
        "top-(--header-height)! h-[calc(100svh-var(--header-height))]!",
      )}
    >
      {isMobile && (
        <div className="shrink-0 px-4 pt-2 pb-1">
          <span aria-hidden className="mx-auto mb-3 block h-1.5 w-11 rounded-full bg-muted-foreground/30" />
          <div className="flex items-center justify-between gap-3">
            <p className="text-lg font-bold">{tHeader("menu")}</p>
            <button
              type="button"
              onClick={() => setOpenMobile(false)}
              aria-label={tHeader("close")}
              className="grid size-9 place-items-center rounded-full bg-sidebar-accent text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <IconX className="size-4.5" />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-sidebar-border bg-background p-2.5">
            <UserAvatar name={platform.name} src={platform.logo?.fileUrl} shape="rounded" tone="brand" className="size-10" />
            <div className="grid min-w-0 leading-tight">
              <span className="truncate text-sm font-bold">{platform.name}</span>
              <span dir="ltr" className="truncate text-start text-xs text-muted-foreground">{subdomain}</span>
            </div>
          </div>
        </div>
      )}

      {!settingsMode && apps.length > 0 && (
        <SidebarHeader className="pb-0">
          <div
            role="tablist"
            aria-label={t("tabs.label")}
            className="grid grid-cols-2 gap-1 rounded-lg bg-sidebar-accent/60 p-1 group-data-[collapsible=icon]:gap-0.5 group-data-[collapsible=icon]:p-0.5"
          >
            <SidebarTab active={!showApps} icon={IconLayoutList} label={t("tabs.general")} onSelect={() => setTabChoice({ apps: false, at: pathname })} />
            <SidebarTab active={showApps} icon={IconApps} label={t("tabs.apps")} onSelect={() => setTabChoice({ apps: true, at: pathname })} />
          </div>
        </SidebarHeader>
      )}

      <SidebarContent ref={contentRef}>
        {settingsMode ? (
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={closeOnMobile}
                  className={cn(itemSize, "text-muted-foreground")}
                  render={<Link href={platformHref(subdomain)} />}
                >
                  <NavBadge icon={side === "right" ? IconArrowRight : IconArrowLeft} />
                  <RailLabel>{t("settingsNav.back")}</RailLabel>
                  <span className={hideOnRail}>{kashida(t("settingsNav.back"))}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>

            <SidebarMenu className="mt-2">
              {settingsNav.map((item) => (
                <NavLink key={item.href} item={item} {...linkProps} />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ) : showApps ? (
          <>
            <SidebarGroup>
              <SidebarMenu>
                {appsNav
                  .filter((category) => category.labelKey === null)
                  .flatMap((category) => category.items)
                  .map((item) => (
                    <NavLink key={item.href} item={item} {...linkProps} />
                  ))}
              </SidebarMenu>
            </SidebarGroup>
            <InstalledAppsNav enabled={showApps} subdomain={subdomain} pathname={pathname} itemSize={itemSize} hideOnRail={hideOnRail} onNavigate={closeOnMobile} />
          </>
        ) : (
          <SidebarGroup>
            <SidebarMenu>
              {platformNav.map((item) => (
                <NavLink key={item.labelKey} item={item} {...linkProps} />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        )}
      </SidebarContent>
      <RailScrollHint target={contentRef} label={t("moreItems")} />

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          {settingsNav.length > 0 &&
            (rail ? (
              <RailFlyout
                item={{
                  ...SETTINGS_ITEM,
                  href: settingsNav[0].href,
                  selfLabelKey: settingsNav[0].labelKey,
                  selfIcon: settingsNav[0].icon,
                  descriptionKey: "groupDesc.settings",
                  children: settingsNav.slice(1),
                }}
                subdomain={subdomain}
                pathname={pathname}
                itemSize={itemSize}
                counts={counts}
                isActive={inSettings}
                activeChild={settingsNav.slice(1).find((child) => {
                  const url = platformHref(subdomain, child.href);
                  return pathname === url || pathname.startsWith(`${url}/`);
                })}
              />
            ) : (
              <NavLink
                item={{ ...SETTINGS_ITEM, href: settingsNav[0].href }}
                forceActive={inSettings}
                {...linkProps}
              />
            ))}
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

function SidebarTab({
  active,
  icon: Icon,
  label,
  onSelect,
}: {
  active: boolean;
  icon: TablerIcon;
  label: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-label={label}
      title={label}
      data-active={active || undefined}
      onClick={onSelect}
      className="flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-md text-[13px] text-sidebar-foreground/70 outline-none transition-colors not-data-active:hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring data-active:bg-sidebar data-active:font-medium data-active:text-sidebar-primary data-active:shadow-xs"
    >
      <Icon className="size-4 shrink-0" stroke={1.75} aria-hidden="true" />
      <span className="truncate group-data-[collapsible=icon]:hidden">{label}</span>
    </button>
  );
}

type NavCounts = Partial<Record<NonNullable<NavItem["count"]>, number>>;

type LinkProps = {
  subdomain: string;
  pathname: string;
  owner: string | undefined;
  itemSize: string;
  hideOnRail: string;
  onNavigate: () => void;
  counts: NavCounts;
};

function useNavCounts(): NavCounts {
  const counts = useNavCountsQuery().data;
  return {
    paperReview: counts?.paperReview ?? 0,
    paymentsReview: counts?.paymentsReview ?? 0,
    courseReviews: counts?.courseReviews ?? 0,
    sharingAlerts: counts?.sharingAlerts ?? 0,
    guardianRequests: counts?.guardianRequests ?? 0,
    cashCloses: counts?.cashCloses ?? 0,
  };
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

function NavLink({
  item,
  forceActive,
  subdomain,
  pathname,
  owner,
  itemSize,
  hideOnRail,
  onNavigate,
  counts,
}: LinkProps & { item: NavItem; forceActive?: boolean }) {
  const t = useTranslations("nav");
  const url = platformHref(subdomain, item.href);
  const label = t(item.labelKey);

  if (item.children) {
    return (
      <NavGroup
        item={item}
        subdomain={subdomain}
        pathname={pathname}
        owner={owner}
        itemSize={itemSize}
        hideOnRail={hideOnRail}
        onNavigate={onNavigate}
        counts={counts}
      />
    );
  }

  const isActive = forceActive ?? owner === item.href;

  if (item.soon) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton disabled className={cn(itemSize, "opacity-60")}>
          <NavBadge icon={item.icon} muted />
          <RailLabel>{label}</RailLabel>
          <span className={hideOnRail}>{kashida(label)}</span>
        </SidebarMenuButton>
        <SidebarMenuBadge>{t("soon")}</SidebarMenuBadge>
      </SidebarMenuItem>
    );
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        onClick={onNavigate}
        className={cn(
          itemSize,
          "data-active:shadow-[inset_2px_0_0_var(--sidebar-primary)]",
          "group-data-[collapsible=icon]:shadow-none!",
          item.danger && !isActive && "text-destructive/80 hover:text-destructive",
        )}
        render={<Link href={url} />}
      >
        <NavBadge icon={item.icon} active={isActive} />
        <RailLabel>{label}</RailLabel>
        <span className={hideOnRail}>{kashida(label)}</span>
        {item.count && <CountPill value={counts[item.count]} className={hideOnRail} />}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function NavGroup({ item, subdomain, pathname, owner, itemSize, hideOnRail, onNavigate, counts }: LinkProps & { item: NavItem }) {
  const t = useTranslations("nav");
  const { state, isMobile } = useSidebar();
  const children = item.children ?? [];

  const activeChild = children.find((child) => child.href === owner);
  const inside = owner === item.href || Boolean(activeChild);
  const rail = state === "collapsed" && !isMobile;
  const self = item.selfLabelKey
    ? { ...item, labelKey: item.selfLabelKey, icon: item.selfIcon ?? item.icon, children: undefined }
    : null;
  const onSelf = inside && !activeChild;
  const isActive = rail ? inside : onSelf && !self;

  const [toggle, setToggle] = useState<{ open: boolean; at: string } | null>(null);
  const open = toggle?.at === pathname ? toggle.open : inside;
  const label = t(item.labelKey);

  if (rail) {
    return (
      <RailFlyout
        item={item}
        subdomain={subdomain}
        pathname={pathname}
        itemSize={itemSize}
        counts={counts}
        isActive={isActive}
        activeChild={activeChild}
      />
    );
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        onClick={() => {
          setToggle({ open: true, at: pathname });
          onNavigate?.();
        }}
        className={cn(
          itemSize,
          "pe-8",
          "data-active:shadow-[inset_2px_0_0_var(--sidebar-primary)]",
          "group-data-[collapsible=icon]:shadow-none!",
        )}
        render={<Link href={platformHref(subdomain, item.href)} />}
      >
        <NavBadge icon={item.icon} active={inside} />
        <RailLabel>{label}</RailLabel>
        <span className={hideOnRail}>{kashida(label)}</span>
        {item.count && !open && <CountPill value={counts[item.count]} className={hideOnRail} />}
      </SidebarMenuButton>

      <SidebarMenuAction
        showOnHover
        aria-label={label}
        aria-expanded={open}
        onClick={() => setToggle({ open: !open, at: pathname })}
        className="top-2.5!"
      >
        <IconChevronDown className={cn("transition-transform", !open && "-rotate-90 rtl:rotate-90")} />
      </SidebarMenuAction>

      {open && (
        <SidebarMenuSub className="mt-1 ms-[20px] me-0 gap-0.5 pe-0">
          {(self ? [self, ...children] : children).map((child) => {
            const ChildIcon = child.icon;
            return (
              <SidebarMenuSubItem
                key={child.href}
                className="before:absolute before:inset-y-2 before:-start-[11.5px] before:w-0.5 before:rounded-full has-data-active:before:bg-sidebar-primary"
              >
                <SidebarMenuSubButton
                  isActive={child === self ? onSelf : child === activeChild}
                  onClick={onNavigate}
                  className="h-8 gap-2.5 text-[13px] text-sidebar-foreground/70 hover:bg-sidebar-accent/60 [&>svg]:size-4 [&>svg]:text-icon data-active:font-medium data-active:[&>svg]:text-sidebar-primary"
                  render={<Link href={platformHref(subdomain, child.href)} />}
                >
                  <ChildIcon stroke={1.5} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{kashida(t(child.labelKey))}</span>
                  {child.count && <CountPill value={counts[child.count]} />}
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            );
          })}
        </SidebarMenuSub>
      )}
    </SidebarMenuItem>
  );
}

function RailFlyout({
  item,
  subdomain,
  pathname,
  itemSize,
  counts,
  isActive,
  activeChild,
}: Pick<LinkProps, "subdomain" | "pathname" | "itemSize" | "counts"> & {
  item: NavItem;
  isActive: boolean;
  activeChild?: NavItem;
}) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const label = t(item.labelKey);
  const close = () => setOpen(false);
  const railElement = () => document.querySelector('[data-slot="sidebar-container"] [data-slot="sidebar-inner"]');

  const rows = [item, ...(item.children ?? [])];
  const current = activeChild ?? (isActive ? item : undefined);

  return (
    <SidebarMenuItem>
      <PreviewCard.Root open={open} onOpenChange={setOpen}>
        <SidebarMenuButton
          isActive={isActive}
          aria-label={label}
          onClick={() => setOpen(true)}
          className={itemSize}
          render={
            <PreviewCard.Trigger
              delay={80}
              closeDelay={120}
              render={<Link href={platformHref(subdomain, item.href)} />}
            />
          }
        >
          <NavBadge icon={item.icon} active={isActive} />
          <RailLabel>{label}</RailLabel>
          {item.count && Boolean(counts[item.count]) && (
            <span className="absolute end-1 top-1 size-2 rounded-full bg-warning ring-2 ring-sidebar" />
          )}
        </SidebarMenuButton>

        <PreviewCard.Portal>
          <PreviewCard.Positioner
            anchor={railElement}
            side="inline-end"
            align="start"
            sideOffset={0}
            className="isolate z-50"
          >
            <PreviewCard.Popup
              data-slot="nav-flyout"
              className="flex h-[calc(100svh-var(--header-height))] w-64 flex-col border-e bg-popover text-popover-foreground shadow-xl outline-none data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-start-2 data-closed:animate-out data-closed:fade-out-0"
            >
              <div className="flex items-start gap-3 border-b px-4 pt-4 pb-3.5">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center">
                  <item.icon className="size-6" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-base font-bold">{label}</p>
                  {item.descriptionKey && (
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {t(item.descriptionKey)}
                    </p>
                  )}
                </div>
              </div>
              <nav aria-label={label} className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-2">
                {rows.map((row) => {
                  const active = row === current;
                  const Icon = row === item ? (item.selfIcon ?? row.icon) : row.icon;
                  return (
                    <Link
                      key={row.href}
                      href={platformHref(subdomain, row.href)}
                      onClick={close}
                      aria-current={active && pathname === platformHref(subdomain, row.href) ? "page" : undefined}
                      data-active={active || undefined}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground/80 outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:bg-accent data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-primary"
                    >
                      <Icon className="size-5 shrink-0 text-icon in-data-active:text-sidebar-primary" aria-hidden="true" />
                      <span className="truncate">{kashida(t(row === item ? (item.selfLabelKey ?? row.labelKey) : row.labelKey))}</span>
                      {row !== item && row.count && <CountPill value={counts[row.count]} />}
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

export function RailLabel({ children }: { children: string }) {
  return (
    <span className="hidden w-full truncate text-center text-[11px] leading-4 font-medium group-data-[collapsible=icon]:block">
      {children}
    </span>
  );
}

function RailScrollHint({ target, label }: { target: RefObject<HTMLDivElement | null>; label: string }) {
  const [more, setMore] = useState(false);

  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const update = () => setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    for (const child of Array.from(el.children)) observer.observe(child);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [target]);

  return (
    <div className="hidden h-7 shrink-0 items-center justify-center group-data-[collapsible=icon]:flex">
      <button
        type="button"
        aria-label={label}
        tabIndex={more ? 0 : -1}
        aria-hidden={!more}
        onClick={() => target.current?.scrollBy({ top: target.current.clientHeight * 0.6, behavior: "smooth" })}
        className={cn(
          "flex size-5 items-center justify-center rounded-full border border-sidebar-border/70 text-muted-foreground/70 transition-opacity duration-200 hover:text-foreground",
          more ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <IconChevronDown mono className="size-3" aria-hidden="true" />
      </button>
    </div>
  );
}
