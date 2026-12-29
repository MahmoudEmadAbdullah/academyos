"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { IconMoonFilled, IconStarFilled, IconSunFilled } from "@easy-edu/icons";

import { routing } from "../../i18n/routing";
import { setLocaleCookie } from "../../lib/utils/locale";
import { applyTheme, type ThemeMode } from "../../lib/utils/theme";

export const headerIconButton =
  "relative grid size-9 shrink-0 place-items-center rounded-full bg-secondary/70 text-primary outline-none transition-colors hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-secondary aria-expanded:ring-2 aria-expanded:ring-primary/20";

const ACCENT = "text-[var(--coral-500)]";

export function ThemeToggle({ initial }: { initial: ThemeMode }) {
  const t = useTranslations("header");
  const [theme, setTheme] = useState<ThemeMode>(initial);
  const dark = theme === "dark";

  const toggle = () => {
    const next: ThemeMode = dark ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? t("lightMode") : t("darkMode")}
      aria-pressed={dark}
      className={headerIconButton}
    >
      {dark ? (
        <IconSunFilled className={`size-5 ${ACCENT}`} />
      ) : (
        <>
          <IconMoonFilled className="size-[18px]" />
          <IconStarFilled className={`absolute top-2 end-2 size-2 ${ACCENT}`} />
        </>
      )}
    </button>
  );
}

const LOCALE_LABEL: Record<string, string> = { ar: "العربية", en: "English" };

export function LanguageMenu() {
  const locale = useLocale();
  const router = useRouter();
  const next = routing.locales.find((option) => option !== locale) ?? locale;

  return (
    <button
      type="button"
      lang={next}
      aria-label={LOCALE_LABEL[next] ?? next}
      title={LOCALE_LABEL[next] ?? next}
      onClick={() => {
        setLocaleCookie(next);
        router.refresh();
      }}
      className={headerIconButton}
    >
      <TranslateGlyph />
    </button>
  );
}

export function TranslateGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <rect x="2" y="2" width="13" height="13" rx="3" fill="currentColor" />
      <text
        x="8.5"
        y="11.6"
        textAnchor="middle"
        fontSize="9"
        fontWeight="700"
        fill="var(--background)"
        fontFamily="var(--font-ui)"
      >
        ع
      </text>
      <rect x="9" y="9" width="13" height="13" rx="3" fill="var(--coral-500)" stroke="var(--background)" strokeWidth="1.5" />
      <text
        x="15.5"
        y="19"
        textAnchor="middle"
        fontSize="9"
        fontWeight="700"
        fill="white"
        fontFamily="var(--font-ui)"
      >
        A
      </text>
    </svg>
  );
}
