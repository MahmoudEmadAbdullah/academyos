import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { routing } from "@academyos/frontend-shared/i18n/routing";

type Locale = (typeof routing.locales)[number];

export default getRequestConfig(async ({ requestLocale }) => {
  const cookieLocale = (await cookies()).get("locale")?.value;
  const requestedLocale = cookieLocale ?? (await requestLocale);
  const locale: Locale = routing.locales.includes(requestedLocale as Locale)
    ? (requestedLocale as Locale)
    : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});