import type { Locale } from "@/i18n/routing";

type Localized = Record<Locale, string>;

export const PLACEHOLDERS = {
  domainUrlShape: {
    ar: "[يُستكمَل: شكل الرابط الجاهز قبل ربط النطاق]",
    en: "[TBD: the default link format before a domain is connected]",
  },
} satisfies Record<string, Localized>;
