import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { SITE_URL } from "@/config/site";
import { routing } from "@/i18n/routing";

import "@easy-edu/icons/styles.css";
import "../globals.css";

const alexandria = localFont({
  variable: "--font-ui",
  display: "swap",
  src: [{ path: "../../assets/fonts/alexandria-variable.woff2", weight: "100 900", style: "normal" }],
});

const plexMono = localFont({
  variable: "--font-plex",
  display: "swap",
  preload: false,
  src: [
    { path: "../../assets/fonts/ibm-plex-mono-400.woff2", weight: "400", style: "normal" },
    { path: "../../assets/fonts/ibm-plex-mono-500.woff2", weight: "500", style: "normal" },
  ],
});

const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem("theme");var d=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}var h=document.documentElement;h.classList.add("rv-js");setTimeout(function(){if(!h.classList.contains("rv-ready"))h.classList.remove("rv-js")},4000)})()`;

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#06122B" },
    { media: "(prefers-color-scheme: dark)", color: "#06122B" },
  ],
};

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "meta" });

  return {
    metadataBase: new URL(SITE_URL),
    generator: "AcademyOS",
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: `/${locale}`,
      languages: { ar: "/ar", en: "/en", "x-default": "/ar" },
    },
    openGraph: {
      type: "website",
      url: `/${locale}`,
      siteName: "AcademyOS",
      title: t("title"),
      description: t("description"),
      locale: locale === "ar" ? "ar_EG" : "en_US",
      alternateLocale: locale === "ar" ? ["en_US"] : ["ar_EG"],
    },
    twitter: { card: "summary_large_image", title: t("title"), description: t("description") },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className={`${alexandria.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
