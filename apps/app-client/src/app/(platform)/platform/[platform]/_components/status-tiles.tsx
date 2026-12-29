import Link from "next/link";
import {
  IconRefresh,
  IconWorld,
  IconLibraryPhoto,
  IconBrush,
  IconLanguage,
} from "@easy-edu/icons";
import { getTranslations } from "next-intl/server";

import { IconBadge } from "@/components/custom/icon-badge";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import type { PlatformOverview } from "@/lib/apis/overview.api";
import { formatBytes } from "@academyos/frontend-shared/lib/utils/format";
import { platformHref } from "@/lib/utils/platform-path";

export async function StatusTiles({
  subdomain,
  overview,
}: {
  subdomain: string;
  overview: PlatformOverview;
}) {
  const t = await getTranslations("overview");
  const to = (section: string) => platformHref(subdomain, section);

  const defaultLanguage = overview.languages.find((item) => item.isDefault);
  const enabledLanguages = overview.languages.filter((item) => item.published).length;
  const liveDomains = overview.domains.filter((item) => item.verified && item.enabled).length;

  const { usedBytes, quotaBytes, files } = overview.media;
  const ratio = quotaBytes ? Math.min(usedBytes / quotaBytes, 1) : 0;

  const tiles = [
    {
      key: "theme",
      href: to("/theme"),
      Icon: IconBrush,
      value: overview.themeUpdate
        ? t("versionValue", { version: overview.themeUpdate.currentVersion })
        : t("noTheme"),
      caption: t("themeCaption"),
      badge: overview.themeUpdate?.available ? t("updateBadge") : null,
    },
    {
      key: "media",
      href: to("/media"),
      Icon: IconLibraryPhoto,
      value: t("filesValue", { count: files }),
      caption:
        quotaBytes === null
          ? t("storageUnlimited", { used: formatBytes(usedBytes) })
          : `${formatBytes(usedBytes)} / ${formatBytes(quotaBytes)}`,
      meter: ratio,
    },
    {
      key: "language",
      href: to("/settings/languages"),
      Icon: IconLanguage,
      value: defaultLanguage?.language?.nativeName ?? t("noLanguage"),
      caption: t("languagesCaption", { count: enabledLanguages }),
    },
    {
      key: "domain",
      href: to("/settings/domains"),
      Icon: IconWorld,
      value: liveDomains > 0 ? t("domainsValue", { count: liveDomains }) : t("noDomain"),
      caption: t("domainCaption"),
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
      {tiles.map(({ key, href, Icon, value, caption, badge, meter }) => (
        <Link
          key={key}
          href={href}
          className="group flex items-center gap-3 rounded-2xl border bg-card p-3.5 transition-colors hover:border-primary/30 hover:bg-secondary/40"
        >
          <IconBadge icon={Icon} className="rounded-xl" />

          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-semibold">{value}</p>
              {badge && (
                <Badge size="sm">
                  <IconRefresh />
                  {badge}
                </Badge>
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground" dir="auto">
              {caption}
            </p>

            {meter !== undefined && (
              <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-muted">
                <span
                  className="block h-full rounded-full bg-primary transition-[width]"
                  style={{ width: `${Math.max(meter * 100, 2)}%` }}
                />
              </span>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}
