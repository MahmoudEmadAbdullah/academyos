import { LEGAL_PAGE_KEYS as LEGAL_PAGES } from "@academyos/constants";

export { LEGAL_PAGES };

export type LegalPageKey = (typeof LEGAL_PAGES)[number];

export const LEGAL_SITE_PATHS: Record<LegalPageKey, string> = { privacy: "privacy", terms: "terms", affiliate: "affiliate/terms" };
