import { TranslationResourceType } from '@academyos/enums';

export const SUPPORTED_LOCALES = ['ar', 'en'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const isSupportedLocale = (value: unknown): value is SupportedLocale =>
  typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);

export const TRANSLATABLE_FIELDS: Readonly<Partial<Record<TranslationResourceType, readonly string[]>>> = {
  [TranslationResourceType.PAGE]: ['title', 'seo.title', 'seo.description'],
  [TranslationResourceType.COURSE]: ['title', 'description'],
  [TranslationResourceType.COURSE_SECTION]: ['title'],
  [TranslationResourceType.LESSON]: ['title', 'body'],
  [TranslationResourceType.OFFER]: ['title'],
  [TranslationResourceType.LEGAL_PAGE]: ['title', 'headline', 'lead'],
  [TranslationResourceType.BLOG_POST]: ['title', 'excerpt', 'seo.title', 'seo.description'],
  [TranslationResourceType.BLOG_CATEGORY]: ['name', 'description'],
  [TranslationResourceType.INSTRUCTOR]: ['name', 'title', 'bio', 'subjects'],
  [TranslationResourceType.COURSE_CATEGORY]: ['name', 'shortName', 'description'],
};

export const TRANSLATABLE_SETTING_TYPES = ['text', 'textarea', 'richtext'] as const;

export const TRANSLATION_VALUE_MAX = 20_000;

export const TRANSLATION_AI_BATCH = 60;

