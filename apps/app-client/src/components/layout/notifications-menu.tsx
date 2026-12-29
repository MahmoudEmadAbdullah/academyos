"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { IconBellFilled, IconBellOff, IconCheck, IconSettings } from "@easy-edu/icons";
import { cn } from "cn";

import { IconBadge } from "@/components/custom/icon-badge";
import { notificationIcon } from "@/components/features/notifications/notification-icons";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import {
  type AppNotification,
  type NotificationScope,
  useMarkNotificationsRead,
  useNotifications,
  useUnreadNotifications,
} from "@/hooks/platforms/use-notifications";
import { notAfter } from "@academyos/frontend-shared/lib/utils/format";
import { notificationHref, platformHref } from "@/lib/utils/platform-path";

import { headerIconButton } from "@academyos/frontend-shared/components/layout/header-actions";

const NOTIFICATIONS_SETTINGS_PATH = "/settings/notifications";

export function NotificationsMenu({ inPlatform = false }: { inPlatform?: boolean }) {
  return inPlatform ? <PlatformNotifications /> : <NotificationsPanel scope={{ kind: "account" }} hrefFor={(link) => link} />;
}

function PlatformNotifications() {
  const { subdomain } = usePlatform();
  return <NotificationsPanel scope={{ kind: "platform", subdomain }} hrefFor={(link) => notificationHref(subdomain, link)} />;
}

function NotificationsPanel({ scope, hrefFor }: { scope: NotificationScope; hrefFor: (link: string) => string }) {
  const t = useTranslations("header");
  const [open, setOpen] = useState(false);
  const unread = useUnreadNotifications(scope);
  const list = useNotifications(scope, open);
  const mark = useMarkNotificationsRead(scope);
  const count = unread.data ?? 0;

  const items = list.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        aria-label={count ? t("notificationsUnread", { count }) : t("notifications")}
        className={headerIconButton}
      >
        <IconBellFilled className="size-5" />
        {count > 0 ? (
          <span
            aria-hidden
            className="absolute -top-0.5 -end-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--coral-500)] px-1 text-[10px] font-semibold leading-none text-white tabular-nums ring-2 ring-sidebar"
          >
            {count > 99 ? "99+" : count}
          </span>
        ) : (
          <span aria-hidden className="absolute top-2 end-2 size-1.5 rounded-full bg-[var(--coral-500)] ring-1 ring-secondary" />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent className="flex max-h-[min(34rem,80vh)] w-[min(27rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl p-0" align="end" sideOffset={8}>
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <span className="text-base font-bold">{t("notifications")}</span>
          <div className="flex items-center gap-1.5">
            {scope.kind === "platform" && (
              <Link
                href={platformHref(scope.subdomain, NOTIFICATIONS_SETTINGS_PATH)}
                aria-label={t("notificationSettings")}
                title={t("notificationSettings")}
                onClick={() => setOpen(false)}
                className="grid size-7 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <IconSettings className="size-[18px]" />
              </Link>
            )}
            <button
              type="button"
              disabled={mark.isPending || count === 0}
              onClick={() => mark.mutate({ all: true })}
              className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:text-muted-foreground"
            >
              <IconCheck className="size-4" />
              {t("markAllRead")}
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {list.isPending ? (
            <div className="space-y-3 p-4">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-12 rounded-lg" />
              ))}
            </div>
          ) : list.isError ? (
            <Empty title={t("notificationsFailed")} hint={list.error.message} />
          ) : !items.length ? (
            <Empty title={t("noNotifications")} hint={t(scope.kind === "account" ? "noAccountNotificationsHint" : "noNotificationsHint")} />
          ) : (
            <ul className="divide-y divide-border/70">
              {items.map((item) => (
                <li key={item._id}>
                  <NotificationRow item={item} scope={scope} href={item.link ? hrefFor(item.link) : null} onOpen={() => setOpen(false)} />
                </li>
              ))}
            </ul>
          )}

          {list.hasNextPage && (
            <div className="border-t border-border p-2">
              <Button variant="ghost" size="sm" className="w-full" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
                {list.isFetchingNextPage && <Spinner />}
                {t("loadMore")}
              </Button>
            </div>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NotificationRow({ item, scope, href, onOpen }: { item: AppNotification; scope: NotificationScope; href: string | null; onOpen: () => void }) {
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const router = useRouter();
  const mark = useMarkNotificationsRead(scope);
  const unread = !item.readAt;

  const open = () => {
    if (unread) mark.mutate({ ids: [item._id] });
    if (href) {
      onOpen();
      router.push(href);
    }
  };

  return (
    <button
      type="button"
      onClick={open}
      className={cn(
        "flex w-full items-start gap-3.5 px-5 py-4 text-start outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted/60",
        unread && "bg-muted/40",
      )}
    >
      <IconBadge icon={notificationIcon(item.type)} size="md" tone={item.urgency === "high" && unread ? "danger" : "brand"} className="mt-0.5" />
      <span className="min-w-0 flex-1 space-y-1">
        <span className={cn("block text-sm leading-6", unread ? "font-bold" : "font-medium text-muted-foreground")}>{item.title}</span>
        <span className="block text-[13px] leading-6 text-muted-foreground">{item.body}</span>
        <time dateTime={item.createdAt} className="block text-xs text-muted-foreground/80">
          {format.relativeTime(notAfter(item.createdAt, now), now)}
        </time>
      </span>
      <span aria-hidden className={cn("mt-2 size-2 shrink-0 rounded-full", unread ? "bg-primary" : "bg-transparent")} />
    </button>
  );
}

function Empty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <IconBadge icon={IconBellOff} size="lg" />
      <div className="space-y-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="max-w-sm text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}
