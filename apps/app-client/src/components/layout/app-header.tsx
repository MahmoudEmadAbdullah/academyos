import Link from "next/link";
import { cookies } from "next/headers";

import { BrandLockup, LogoMark } from "@academyos/frontend-shared/components/custom/logo";
import { HOME_ROUTE } from "@/lib/constants/auth.constant";
import { THEME_COOKIE } from "@academyos/frontend-shared/lib/utils/theme";
import type { AuthUser } from "@/lib/types/auth";

import { CommandPalette } from "./command-palette";
import { LanguageMenu, ThemeToggle } from "@academyos/frontend-shared/components/layout/header-actions";
import { NotificationsMenu } from "./notifications-menu";
import { SidebarToggle } from "./sidebar-toggle";
import { CommunityLink } from "./community-link";
import { UserMenu } from "./user-menu";
import { WalletChip } from "./wallet-chip";

export async function AppHeader({
  user,
  inPlatform = false,
}: {
  user: AuthUser;
  inPlatform?: boolean;
}) {
  const theme = (await cookies()).get(THEME_COOKIE)?.value === "dark" ? "dark" : "light";

  return (
    <header
      className="sticky top-0 z-20 grid h-(--header-height) shrink-0 grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-sidebar-border bg-sidebar px-3 text-sidebar-foreground md:grid-cols-[minmax(max-content,1fr)_minmax(0,32rem)_minmax(max-content,1fr)] md:px-5"
    >
      <div className="flex items-center gap-2">
        {inPlatform && <SidebarToggle />}
        <Link
          href={HOME_ROUTE}
          className="flex items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <BrandLockup className="hidden text-sm md:inline-flex" markClassName="size-8" />
          <LogoMark className={inPlatform ? "hidden" : "size-8 md:hidden"} />
        </Link>
      </div>

      <div className="flex min-w-0 justify-center">
        {inPlatform && <CommandPalette />}
      </div>

      <div className="flex items-center justify-end gap-1.5">
        <WalletChip />
        <div className="hidden items-center gap-1.5 md:flex">
          <LanguageMenu />
          <ThemeToggle initial={theme} />
          <CommunityLink />
        </div>
        <NotificationsMenu inPlatform={inPlatform} />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
