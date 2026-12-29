"use client";

import { usePlatformLanguages } from "../_hooks/use-platform-settings";

export function useTranslationTarget() {
  const languages = usePlatformLanguages();
  const target = (languages.data ?? []).find((item) => !item.isDefault) ?? null;
  return { languages, target };
}
