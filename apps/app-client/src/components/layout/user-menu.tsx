"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import {
  IconChevronDown as ChevronDown,
  IconLogout as LogOut,
  IconUser as UserRound,
  IconLayoutGrid as Grid,
  IconWallet as Wallet,
  IconAffiliate as Affiliate,
  IconMessages as Community,
  IconLanguage as Language,
  IconMoon as Moon,
  IconSun as Sun,
} from "@easy-edu/icons";

import { routing } from "@academyos/frontend-shared/i18n/routing";
import { setLocaleCookie } from "@academyos/frontend-shared/lib/utils/locale";
import { applyTheme } from "@academyos/frontend-shared/lib/utils/theme";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { useOptionalPlatform } from "@/components/providers/components/platform.provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@academyos/frontend-shared/components/ui/dropdown-menu";
import {
  AFFILIATE_ROUTE,
  HOME_ROUTE,
  LOGIN_ROUTE,
  PARK_ACCOUNT_ROUTE,
  PROFILE_ROUTE,
  WALLET_ROUTE,
} from "@/lib/constants/auth.constant";
import type { AuthUser } from "@/lib/types/auth";

export function UserMenu({ user }: { user: AuthUser }) {
  const t = useTranslations("nav");
  const tHeader = useTranslations("header");
  const current = useOptionalPlatform();

  const contact = user.email ?? user.phone ?? "";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("account")}
        className="flex h-11 shrink-0 items-center gap-2.5 rounded-xl ps-1.5 pe-2 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
      >
        {current ? (
          <UserAvatar
            name={current.platform.name}
            src={current.platform.logo?.fileUrl}
            shape="rounded"
            tone="brand"
            className="size-9"
          />
        ) : (
          <UserAvatar name={user.fullname} src={user.avatarUrl} className="size-9" />
        )}
        <span className="hidden min-w-0 text-start leading-tight sm:grid">
          <span className="text-xs text-muted-foreground">{tHeader("greeting")}</span>
          <span className="max-w-32 truncate text-sm font-bold xl:max-w-44" title={current ? current.platform.name : user.fullname}>
            {current ? current.platform.name : user.fullname}
          </span>
        </span>
        <ChevronDown className="hidden size-3.5 shrink-0 text-muted-foreground sm:block" />
      </DropdownMenuTrigger>

      <DropdownMenuContent className="min-w-60" align="end" sideOffset={8}>
      <div className="flex items-center gap-2 px-1.5 py-1.5">
          <UserAvatar
            name={user.fullname}
            src={user.avatarUrl}
            className="size-9"
          />
          <div className="grid min-w-0 flex-1 text-start leading-tight">
            <span className="truncate text-sm font-medium">{user.fullname}</span>
            {contact && (
              <span className="truncate text-xs text-muted-foreground">
                <LtrText numeric={!user.email}>{contact}</LtrText>
              </span>
            )}
          </div>
        </div>

        <DropdownMenuSeparator />

        {current && (
          <DropdownMenuItem render={<Link href={HOME_ROUTE} />}>
            <Grid />
            {tHeader("allPlatforms")}
          </DropdownMenuItem>
        )}

        <DropdownMenuItem render={<Link href={PROFILE_ROUTE} />}>
          <UserRound />
          {t("profile")}
        </DropdownMenuItem>

        <DropdownMenuItem render={<Link href={WALLET_ROUTE} />}>
          <Wallet />
          {t("wallet")}
        </DropdownMenuItem>

        <DropdownMenuItem render={<Link href={AFFILIATE_ROUTE} />}>
          <Affiliate />
          {t("affiliate")}
        </DropdownMenuItem>

        <MobileHeaderItems />

        <DropdownMenuItem
          variant="destructive"
          onClick={async () => {
            const parked = await fetch(PARK_ACCOUNT_ROUTE, { method: "POST" }).catch(() => null);
            if (!parked?.ok) await signOut({ redirectTo: LOGIN_ROUTE });
            else window.location.assign(LOGIN_ROUTE);
          }}
        >
          <LogOut />
          {t("logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileHeaderItems() {
  const tHeader = useTranslations("header");
  const locale = useLocale();
  const router = useRouter();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const next = routing.locales.find((option) => option !== locale) ?? locale;

  return (
    <div className="md:hidden">
      <DropdownMenuItem render={<Link href="/community" />}>
        <Community />
        {tHeader("community")}
      </DropdownMenuItem>
      <DropdownMenuItem
        lang={next}
        onClick={() => {
          setLocaleCookie(next);
          router.refresh();
        }}
      >
        <Language />
        {tHeader("otherLanguage")}
      </DropdownMenuItem>
      <DropdownMenuItem
        closeOnClick={false}
        onClick={() => {
          applyTheme(dark ? "light" : "dark");
          setDark(!dark);
        }}
      >
        {dark ? <Sun /> : <Moon />}
        {dark ? tHeader("lightMode") : tHeader("darkMode")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
    </div>
  );
}
