import Link from "next/link";
import { cookies } from "next/headers";

import { BrandLockup, LogoMark } from "@academyos/frontend-shared/components/custom/logo";
import { HOME_ROUTE } from "@/lib/constants/auth.constant";
import { THEME_COOKIE } from "@academyos/frontend-shared/lib/utils/theme";

import { LanguageMenu, ThemeToggle } from "@academyos/frontend-shared/components/layout/header-actions";
import { HeaderCrumbs } from "./header-crumbs";
import { HeaderSearch } from "./header-search";
import { SidebarToggle } from "./sidebar-toggle";
import { UserMenu } from "./user-menu";

export async function AppHeader() {
  const theme = (await cookies()).get(THEME_COOKIE)?.value === "dark" ? "dark" : "light";

  return (
    <header
      className="sticky top-0 z-20 grid h-(--header-height) shrink-0 grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-sidebar-border bg-sidebar px-3 text-sidebar-foreground md:grid-cols-[1fr_minmax(0,36rem)_1fr] md:px-5"
    >
      <div className="flex min-w-0 items-center gap-3">
        <SidebarToggle />
        <Link
          href={HOME_ROUTE}
          className="flex shrink-0 items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <BrandLockup className="hidden text-sm md:inline-flex" markClassName="size-8" />
          <LogoMark className="size-8 md:hidden" />
        </Link>
        <HeaderCrumbs />
      </div>

      <div className="flex min-w-0 justify-center">
        <HeaderSearch />
      </div>

      <div className="flex items-center justify-end gap-1.5">
        <LanguageMenu />
        <ThemeToggle initial={theme} />
        <UserMenu />
      </div>
    </header>
  );
}
