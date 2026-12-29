"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";

import { TranslateGlyph } from "./header-actions";
import { routing } from "../../i18n/routing";
import { setLocaleCookie } from "../../lib/utils/locale";

const LABELS: Record<string, string> = { ar: "العربية", en: "English" };

export function LocaleSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const next = routing.locales.find((option) => option !== locale) ?? locale;

  return (
    <button
      type="button"
      lang={next}
      onClick={() => {
        setLocaleCookie(next);
        router.refresh();
      }}
      className="inline-flex h-9 items-center gap-2 rounded-full bg-secondary/70 ps-2 pe-3.5 text-sm font-medium text-primary outline-none transition-colors hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <TranslateGlyph />
      {LABELS[next] ?? next}
    </button>
  );
}
