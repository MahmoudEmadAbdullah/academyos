export const FAQ_PAGES = ['home', 'pricing'] as const;

export type FaqPage = (typeof FAQ_PAGES)[number];

export const LEGAL_PAGE_KEYS = ['privacy', 'terms', 'affiliate'] as const;

export type LegalPageKey = (typeof LEGAL_PAGE_KEYS)[number];
