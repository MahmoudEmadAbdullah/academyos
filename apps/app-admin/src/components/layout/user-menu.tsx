"use client";

import { signOut } from "next-auth/react";
import { useTranslations } from "next-intl";
import { IconChevronDown, IconLogout, IconShieldCheck } from "@easy-edu/icons";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { UserAvatar } from "@academyos/frontend-shared/components/custom/user-avatar";
import { useAdmin } from "@/components/providers/components/admin.provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { LOGIN_ROUTE } from "@/lib/constants/auth.constant";
import { announceLogout } from "@/lib/utils/auth-broadcast";

export function UserMenu() {
  const t = useTranslations("header");
  const { user, access } = useAdmin();
  const contact = user.email ?? user.phone ?? "";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("account")}
        className="flex h-11 shrink-0 items-center gap-2.5 rounded-xl ps-1.5 pe-2 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
      >
        <span className="hidden min-w-0 text-end leading-tight sm:grid">
          <span className="max-w-40 truncate text-sm font-bold">{user.fullname}</span>
          <span className="truncate text-[11px] font-medium tracking-wide text-muted-foreground">{access.roleName}</span>
        </span>
        <UserAvatar name={user.fullname} src={user.avatarUrl} shape="rounded" className="size-10" />
        <IconChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>

      <DropdownMenuContent className="min-w-60" align="end" sideOffset={8}>
        <div className="flex items-center gap-2 px-1.5 py-1.5">
          <UserAvatar name={user.fullname} src={user.avatarUrl} className="size-9" />
          <div className="grid min-w-0 flex-1 text-start leading-tight">
            <span className="truncate text-sm font-medium">{user.fullname}</span>
            {contact && (
              <span className="truncate text-xs text-muted-foreground">
                <LtrText numeric={!user.email}>{contact}</LtrText>
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 px-1.5 pb-1.5 text-xs text-muted-foreground">
          <IconShieldCheck className="size-4 shrink-0 text-icon" aria-hidden="true" />
          <span className="truncate">
            {t("role")}: <span className="font-medium text-foreground">{access.roleName}</span>
          </span>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={async () => {
            announceLogout();
            await signOut({ redirectTo: LOGIN_ROUTE });
          }}
        >
          <IconLogout />
          {t("logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
