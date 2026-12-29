import { cache } from "react";

import { relayHeaders } from "./visitor-ip";
import type {
  FaqPage,
  LegalPageKey,
  SupportChannelKind as SharedSupportChannelKind,
} from "@academyos/constants";
import type { EntitlementKind, EnumKey } from "@academyos/enums";

const LOCAL_API = "http://localhost:4000/graphql";

export const API_URL = process.env.ACADEMYOS_API_URL || (process.env.NODE_ENV === "development" ? LOCAL_API : "");

export const REVALIDATE_SECONDS = 300;

export type Localized = { ar: string; en: string };

export type PlanEntitlement = {
  key: string;
  kind: EnumKey<typeof EntitlementKind>;
  group: string;
  groupLabel: Localized;
  label: Localized;
  unit: string | null;
  enabled: boolean | null;
  limit: number | null;
};

export type Plan = {
  key: string;
  recommended: boolean;
  name: Localized;
  description: Localized;
  features: Localized[];
  prices: { monthly: number; quarterly: number; yearly: number };
  entitlements: PlanEntitlement[];
};

export type { FaqPage };

export type FaqCategory = {
  key: string;
  title: Localized;
  pages: FaqPage[];
  items: { key: string; question: Localized; answer: Localized }[];
};

export type SiteData = { plans: Plan[]; trialDays: number; faq: FaqCategory[] };

const QUERY = `
  query SiteData {
    billingPlans {
      trialDays
      plans {
        key recommended
        name { ar en } description { ar en } features { ar en }
        prices { monthly quarterly yearly }
        entitlements { key kind group groupLabel { ar en } label { ar en } unit enabled limit }
      }
    }
    siteFaq {
      categories { key title { ar en } pages items { key question { ar en } answer { ar en } } }
    }
  }
`;

export const getSiteData = cache(async (): Promise<SiteData | null> => {
  if (!API_URL) return null;

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: QUERY }),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) return null;

    const body = (await response.json()) as {
      data?: {
        billingPlans: { trialDays: number; plans: (Omit<Plan, "prices"> & { prices: Plan["prices"] | null })[] };
        siteFaq: { categories: FaqCategory[] };
      };
    };
    if (!body.data) return null;

    return {
      trialDays: body.data.billingPlans.trialDays,
      plans: body.data.billingPlans.plans.filter((plan): plan is Plan => Boolean(plan.prices)),
      faq: body.data.siteFaq.categories,
    };
  } catch {
    return null;
  }
});

export const pick = (text: Localized | null | undefined, locale: string): string =>
  text ? (locale === "en" ? text.en || text.ar : text.ar || text.en) : "";

export const planLabel = (name: Localized): string => {
  const ar = name.ar?.trim();
  const en = name.en?.trim();
  return ar && en && ar !== en ? `${ar} - ${en}` : ar || en || "";
};

export type SiteTheme = {
  key: string;
  name: Localized;
  description: Localized;
  tags: Localized[];
  cover: Localized;
  demoUrl: string | null;
  installs: number;
  rating: number;
  ratingCount: number;
  isDefault: boolean;
};

const THEMES_QUERY = `
  query SiteThemes {
    themes {
      data { key name nameEn description descriptionEn tags { ar en } previewUrl previewUrlEn demoUrl installsCount ratingAverage ratingCount isDefault }
    }
  }
`;

type ApiTheme = {
  key: string;
  name: string;
  nameEn: string | null;
  description: string | null;
  descriptionEn: string | null;
  tags: Localized[];
  previewUrl: string | null;
  previewUrlEn: string | null;
  demoUrl: string | null;
  installsCount: number;
  ratingAverage: number;
  ratingCount: number;
  isDefault: boolean;
};

export const getSiteThemes = cache(async (): Promise<SiteTheme[] | null> => {
  if (!API_URL) return null;

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: THEMES_QUERY }),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) return null;

    const body = (await response.json()) as { data?: { themes: { data: ApiTheme[] } } };
    if (!body.data) return null;

    return body.data.themes.data
      .map((theme) => ({
        key: theme.key,
        name: { ar: theme.name, en: theme.nameEn ?? "" },
        description: { ar: theme.description ?? "", en: theme.descriptionEn ?? "" },
        tags: theme.tags ?? [],
        cover: { ar: theme.previewUrl ?? "", en: theme.previewUrlEn ?? "" },
        demoUrl: theme.demoUrl,
        installs: theme.installsCount,
        rating: theme.ratingAverage,
        ratingCount: theme.ratingCount,
        isDefault: theme.isDefault,
      }))
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  } catch {
    return null;
  }
});

export type SupportChannelKind =
  SharedSupportChannelKind;

export type SupportChannel = {
  id: string;
  kind: SupportChannelKind;
  label: Localized | null;
  value: string;
  valueEn: string | null;
};

const SUPPORT_QUERY = `
  query SiteSupportChannels {
    supportChannels { channels { _id kind label { ar en } value valueEn } }
  }
`;

export const getSupportChannels = cache(async (): Promise<SupportChannel[]> => {
  if (!API_URL) return [];
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: SUPPORT_QUERY }),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) return [];
    const body = (await response.json()) as {
      data?: { supportChannels: { channels: (Omit<SupportChannel, "id"> & { _id: string })[] } };
    };
    return (body.data?.supportChannels.channels ?? []).map(({ _id, ...channel }) => ({ id: _id, ...channel }));
  } catch {
    return [];
  }
});

const SEND_CONTACT = `
  mutation SendContactMessage($input: ApiSendContactMessageInput!) {
    sendContactMessage(input: $input) { success }
  }
`;

export type ContactInput = { name: string; email: string; phone: string; message: string };

export async function submitContactMessage(
  input: ContactInput,
  context: { locale: string; ip: string | null },
): Promise<{ ok: true } | { ok: false; message: string | null }> {
  if (!API_URL) return { ok: false, message: null };
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-locale": context.locale,
        ...relayHeaders(context.ip),
      },
      body: JSON.stringify({ query: SEND_CONTACT, variables: { input } }),
      cache: "no-store",
    });
    const body = (await response.json()) as { data?: { sendContactMessage: { success: boolean } } | null; errors?: { message: string }[] };
    if (body.data?.sendContactMessage.success) return { ok: true };
    return { ok: false, message: body.errors?.[0]?.message ?? null };
  } catch {
    return { ok: false, message: null };
  }
}

export type { LegalPageKey };

export const LEGAL_PATHS: Record<LegalPageKey, string> = { privacy: "privacy", terms: "terms", affiliate: "affiliate/terms" };

export type LegalPage = {
  key: LegalPageKey;
  title: Localized;
  headline: Localized;
  lead: Localized;
  sections: { title: Localized; body: Localized }[];
  updatedAt: string;
};

const LEGAL_QUERY = `
  query SiteLegalPage($key: String!) {
    legalPage(key: $key) {
      page { key title { ar en } headline { ar en } lead { ar en } sections { title { ar en } body { ar en } } updatedAt }
    }
  }
`;

export const getLegalPage = cache(async (key: LegalPageKey): Promise<LegalPage | null> => {
  if (!API_URL) return null;
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: LEGAL_QUERY, variables: { key } }),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: { legalPage: { page: LegalPage } } | null };
    return body.data?.legalPage.page ?? null;
  } catch {
    return null;
  }
});

export type AffiliateProgram = {
  enabled: boolean;
  rateBps: number;
  holdDays: number;
  minPayoutMinor: number;
  cookieDays: number;
};

const AFFILIATE_QUERY = `
  query SiteAffiliateProgram {
    affiliateProgram { program { enabled rateBps holdDays minPayoutMinor cookieDays } }
  }
`;

export const getAffiliateProgram = cache(async (): Promise<AffiliateProgram | null> => {
  if (!API_URL) return null;
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: AFFILIATE_QUERY }),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: { affiliateProgram: { program: AffiliateProgram } } | null };
    return body.data?.affiliateProgram.program ?? null;
  } catch {
    return null;
  }
});
