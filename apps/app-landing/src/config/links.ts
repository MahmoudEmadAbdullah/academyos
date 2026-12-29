const LOCAL_DASHBOARD = "http://localhost:3000";

const DASHBOARD = (
  process.env.NEXT_PUBLIC_DASHBOARD_URL || (process.env.NODE_ENV === "development" ? LOCAL_DASHBOARD : "")
).replace(/\/$/, "");

export const LINKS = {
  login: DASHBOARD ? `${DASHBOARD}/login` : "#login",
  start: DASHBOARD ? `${DASHBOARD}/register` : "#start",
  affiliate: DASHBOARD ? `${DASHBOARD}/affiliate` : "#start",
} as const;

export const startHref = (cta: string) => (DASHBOARD ? `${LINKS.start}?cta=${encodeURIComponent(cta)}` : LINKS.start);

export const contactHref = (locale: string) => `/${locale}/contact`;

export const privacyHref = (locale: string) => `/${locale}/privacy`;

export const termsHref = (locale: string) => `/${locale}/terms`;

export const affiliateHref = (locale: string) => `/${locale}/affiliate`;

export const affiliateTermsHref = (locale: string) => `/${locale}/affiliate/terms`;
