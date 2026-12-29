import { type TablerIcon, IconHome } from "@easy-edu/icons";

import { APPS_NAV, type NavItem, PLATFORM_NAV, SETTINGS_ITEM, SETTINGS_NAV } from "@/lib/constants/navigation.constant";
import { platformHref } from "@/lib/utils/platform-path";

export type AssistantSection = {
  nav: string;
  key: string;
  specific: boolean;
  icon: TablerIcon;
};

const flatten = (items: NavItem[]): NavItem[] => items.flatMap((item) => [item, ...flatten(item.children ?? [])]);

const PAGES = flatten([...PLATFORM_NAV, ...APPS_NAV.flatMap((category) => category.items), SETTINGS_ITEM, ...SETTINGS_NAV]).sort((a, b) => b.href.length - a.href.length);

const SUGGESTIONS: [prefix: string, key: string][] = [
  ["/courses/coupons", "coupons"],
  ["/courses/offers", "offers"],
  ["/courses", "courses"],
  ["/students/at-risk", "atRisk"],
  ["/students/groups", "groups"],
  ["/students", "students"],
  ["/payments/review", "review"],
  ["/payments/recovery", "recovery"],
  ["/payments", "payments"],
  ["/analytics", "analytics"],
  ["/media", "media"],
  ["/theme", "theme"],
];

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

export function resolveAssistantSection(pathname: string, subdomain: string): AssistantSection {
  const base = platformHref(subdomain);
  const inside = pathname.startsWith(base) ? pathname.slice(base.length) : "";

  const page = PAGES.find((item) => under(inside, item.href)) ?? PLATFORM_NAV[0];
  const key = SUGGESTIONS.find(([prefix]) => under(inside, prefix))?.[1];

  return { nav: page.labelKey, key: key ?? "home", specific: Boolean(key), icon: key ? page.icon : IconHome };
}
