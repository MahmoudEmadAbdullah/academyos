import { IconLanguage } from "@easy-edu/icons";
import { getTranslations } from "next-intl/server";

import { BrandLockup } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { affiliateHref, affiliateTermsHref, contactHref, LINKS, privacyHref, termsHref } from "@/config/links";
import { getSupportChannels, pick } from "@/lib/site-api";
import { channelHref, isCardKind } from "@/lib/support-channels";

import { ChannelIcon } from "./channel-icon";
import type { Locale } from "@/i18n/routing";

export async function Footer({ locale }: { locale: Locale }) {
  const t = await getTranslations("footer");
  const meta = await getTranslations("meta");
  const contact = await getTranslations("contact");
  const other = locale === "ar" ? "en" : "ar";
  const social = (await getSupportChannels()).filter((channel) => !isCardKind(channel));

  const columns = [
    {
      title: t("product"),
      links: [
        { href: "#features", label: t("features") },
        { href: "#builder", label: t("builder") },
        { href: "#templates", label: t("templates") },
        { href: "#pricing", label: t("pricing") },
      ],
    },
    {
      title: t("support"),
      links: [
        { href: "#faq", label: t("faq") },
        { href: `/${locale}/blog`, label: t("blog") },
        { href: contactHref(locale), label: t("contact") },
        { href: affiliateHref(locale), label: t("affiliate") },
        { href: LINKS.login, label: t("login") },
      ],
    },
    {
      title: t("legal"),
      links: [
        { href: termsHref(locale), label: t("terms") },
        { href: privacyHref(locale), label: t("privacy") },
        { href: affiliateTermsHref(locale), label: t("affiliateTerms") },
      ],
    },
  ];

  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <span aria-label={meta("brand")}>
              <BrandLockup className="text-[16.3px]" markClassName="size-[38px]" />
            </span>
            <p className="muted foot-tag">{t("tagline")}</p>
            {social.length > 0 && (
              <ul className="foot-social" aria-label={contact("follow")}>
                {social.map((channel) => {
                  const name = channel.label ? pick(channel.label, locale) : contact(`kind.${channel.kind}`);
                  return (
                    <li key={channel.id}>
                      <a href={channelHref(channel)} target="_blank" rel="noopener" aria-label={name} title={name}>
                        <ChannelIcon kind={channel.kind} className="foot-social-icon" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="foot-h">{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="foot-bot">
          <span>{t("rights")}</span>
          <span className="ctl">
            <a className="foot-tg" href={`/${other}`} hrefLang={other} lang={other}>
              <IconLanguage className="i" aria-hidden="true" />
              {t("otherLocale")}
            </a>
            <ThemeToggle toLight={t("toLight")} toDark={t("toDark")} />
          </span>
        </div>
      </div>
    </footer>
  );
}
