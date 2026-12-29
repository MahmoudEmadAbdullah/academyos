import { getFormatter, getTranslations } from "next-intl/server";

import { startHref } from "@/config/links";
import type { Locale } from "@/i18n/routing";
import { getSiteThemes, pick } from "@/lib/site-api";

import { ThemeShowcase, type ShowcaseItem } from "./theme-showcase";

export async function Templates({ locale }: { locale: Locale }) {
  const [t, format, themes] = await Promise.all([getTranslations("templates"), getFormatter(), getSiteThemes()]);

  const items: ShowcaseItem[] = (themes ?? []).map((theme) => ({
    key: theme.key,
    name: pick(theme.name, locale),
    description: pick(theme.description, locale),
    tags: theme.tags.map((tag) => pick(tag, locale)).filter(Boolean),
    cover: pick(theme.cover, locale) || null,
    demoUrl: theme.demoUrl,
    installs: t("installs", { count: theme.installs }),
    rating: theme.ratingCount
      ? { value: format.number(theme.rating, { maximumFractionDigits: 1 }), label: t("rating", { value: format.number(theme.rating, { maximumFractionDigits: 1 }) }) }
      : null,
    isDefault: theme.isDefault,
  }));

  return (
    <section className="sec tsc-sec" id="templates">
      <div className="wrap">
        <div className="rv sec-head-center">
          <span className="tsc-pill">{t("eyebrow")}</span>
          <h2 className="h2" style={{ maxWidth: "22ch" }}>
            {t("title")}
          </h2>
          <p className="lead">{t("lead")}</p>
        </div>
        {!items.length && <p className="tsc-empty">{t("unavailable")}</p>}
      </div>

      {items.length > 0 && (
        <ThemeShowcase
          items={items}
          createHref={startHref("home.templates")}
          labels={{
            preview: t("preview"),
            create: t("create"),
            by: t("by"),
            defaultBadge: t("defaultBadge"),
            prev: t("prev"),
            next: t("next"),
            list: t("list"),
          }}
        />
      )}
    </section>
  );
}
