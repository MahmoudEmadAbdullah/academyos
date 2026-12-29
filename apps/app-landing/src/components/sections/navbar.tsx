import { getTranslations } from "next-intl/server";

import { contactHref, LINKS, startHref } from "@/config/links";
import type { Locale } from "@/i18n/routing";

import { NavbarShell } from "./navbar-shell";

export async function Navbar({ locale, page = "home", otherPage, overlay = false }: { locale: Locale; page?: string; otherPage?: string; overlay?: boolean }) {
  const t = await getTranslations("nav");
  const meta = await getTranslations("meta");
  const footer = await getTranslations("footer");
  const other = locale === "ar" ? "en" : "ar";
  const base = page === "home" ? "" : `/${locale}`;

  return (
    <NavbarShell
      otherLocale={other}
      otherHref={page === "home" ? `/${other}` : `/${other}/${otherPage ?? page}`}
      homeHref={page === "home" ? "#top" : `/${locale}`}
      solid={!overlay && page !== "home"}
      links={[
        { href: `${base}#features`, label: t("features") },
        { href: `${base}#templates`, label: t("templates") },
        { href: page === "pricing" ? "#top" : `/${locale}/pricing`, label: t("pricing") },
        { href: page === "home" || page === "pricing" ? "#faq" : `/${locale}#faq`, label: t("faq") },
        { href: page === "blog" ? "#top" : `/${locale}/blog`, label: t("blog") },
        { href: page === "contact" ? "#top" : contactHref(locale), label: t("contact") },
      ]}
      loginHref={LINKS.login}
      startHref={startHref("nav")}
      labels={{
        brand: meta("brand"),
        sections: t("sections"),
        login: t("login"),
        cta: t("cta"),
        menu: t("menu"),
        closeMenu: t("closeMenu"),
        otherLocale: t("otherLocale"),
        otherLocaleShort: t("otherLocaleShort"),
        toLight: footer("toLight"),
        toDark: footer("toDark"),
      }}
    />
  );
}
