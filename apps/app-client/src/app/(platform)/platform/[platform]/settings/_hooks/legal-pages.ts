import { PLATFORM_LEGAL_KEYS } from "@academyos/constants";

export { PLATFORM_LEGAL_KEYS };

export type PlatformLegalKey = (typeof PLATFORM_LEGAL_KEYS)[number];

export const LEGAL_LIMITS = { sections: 30, title: 120, lead: 600, body: 5000 } as const;

export const isLegalKey = (value: string): value is PlatformLegalKey => (PLATFORM_LEGAL_KEYS as readonly string[]).includes(value);
