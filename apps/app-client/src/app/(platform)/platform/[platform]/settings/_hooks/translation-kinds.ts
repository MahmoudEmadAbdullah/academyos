import type { EnumKey, TranslationKind as TranslationKindEnum } from "@academyos/enums";

export type TranslationKind = EnumKey<typeof TranslationKindEnum>;
export const TRANSLATION_KINDS: TranslationKind[] = ["PAGE", "COURSE", "OFFER", "MENU", "LEGAL", "BLOG", "INSTRUCTOR", "CATEGORY"];
