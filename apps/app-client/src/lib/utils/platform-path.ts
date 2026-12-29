export const PLATFORM_ROOT = "/platform";

export const BUILDER_ROOT = "/builder";

const PLATFORM_SCOPED_ROOTS = [PLATFORM_ROOT, BUILDER_ROOT];

export function platformFromPath(pathname: string | null | undefined): string | null {
  if (!pathname) return null;

  const roots = PLATFORM_SCOPED_ROOTS.map((root) => root.slice(1)).join("|");
  const match = pathname.match(new RegExp(`^/(?:${roots})/([^/?#]+)`));
  if (!match) return null;

  try {
    return decodeURIComponent(match[1]) || null;
  } catch {
    return match[1] || null;
  }
}

export const platformHref = (subdomain: string, section = "") =>
  `${PLATFORM_ROOT}/${encodeURIComponent(subdomain)}${section}`;

const ACCOUNT_ROOTS = ["/affiliate", "/community"];
const isAccountLink = (link: string) => ACCOUNT_ROOTS.some((root) => link === root || link.startsWith(`${root}/`) || link.startsWith(`${root}?`));

export const notificationHref = (subdomain: string, link: string) =>
  platformFromPath(link) || isAccountLink(link) ? link : platformHref(subdomain, link);

export const builderHref = (subdomain: string) =>
  `${BUILDER_ROOT}/${encodeURIComponent(subdomain)}`;
