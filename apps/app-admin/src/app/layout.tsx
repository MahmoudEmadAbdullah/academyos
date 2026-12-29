import type { Metadata } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";

import { Providers } from "@/components/providers";
import { APP_NAME } from "@/lib/constants/api.constant";
import { THEME_COOKIE } from "@academyos/frontend-shared/lib/utils/theme";

import "@easy-edu/icons/styles.css";
import "./globals.css";

const alexandria = localFont({
  variable: "--font-ui",
  display: "swap",
  src: [{ path: "../assets/fonts/alexandria-variable.woff2", weight: "100 900", style: "normal" }],
});

const plexMono = localFont({
  variable: "--font-mono",
  display: "swap",
  src: [
    { path: "../assets/fonts/ibm-plex-mono-400.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/ibm-plex-mono-500.woff2", weight: "500", style: "normal" },
  ],
});

export const metadata: Metadata = {
  title: { default: `${APP_NAME} · لوحة التحكم`, template: `%s · ${APP_NAME}` },
  description: "لوحة تحكم أكاديمي أو إس — منصّتك التعليمية المتكاملة",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [locale, cookieStore] = await Promise.all([getLocale(), cookies()]);
  const direction = locale === "ar" ? "rtl" : "ltr";

  const dark = cookieStore.get(THEME_COOKIE)?.value === "dark";

  return (
    <html
      lang={locale}
      dir={direction}
      className={`${alexandria.variable} ${plexMono.variable} h-full antialiased${dark ? " dark" : ""}`}
      style={{ colorScheme: dark ? "dark" : "light" }}
    >
      <body className="flex min-h-full flex-col font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
