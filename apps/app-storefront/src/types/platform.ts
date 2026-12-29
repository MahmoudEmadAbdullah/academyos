export interface Media {
  scid: string;
  fileUrl: string;
  alt?: string | null;
  width?: number | null;
  height?: number | null;
}

export interface DesignTokens {
  colors?: Record<string, string>;
  fonts?: Record<string, string>;
  radii?: Record<string, string>;
  spacing?: Record<string, string>;
  shadows?: Record<string, string>;
}

export interface Section {
  id: string;
  widget: string;
  visible: boolean;
  settings: Record<string, unknown>;
  blocks?: Block[];
  resolved?: Record<string, unknown> | null;
}

export interface Block {
  id: string;
  type: string;
  settings: Record<string, unknown>;
  resolved?: Record<string, unknown> | null;
}

export interface CourseCard {
  id: string;
  title: string;
  slug: string;
  href: string;
  description: string | null;
  cover: string | null;
  access: string;
  lessons: number;
  durationSec: number;
  certificate?: boolean;
  rating?: { average: number | null; count: number };
  instructors?: { name: string; slug: string; href: string; photo: string | null }[];
  categories?: { id: string; name: string; shortName: string; slug: string; href: string }[];
  price: {
    amountMinor: number;
    listAmountMinor?: number;
    earlyEndsAt?: string | null;
    currency: string;
    durationDays: number | null;
  } | null;
}

export interface MenuLink {
  title: string;
  href: string;
  newTab: boolean;
  children: MenuLink[];
}

export interface ResolvedMenu {
  handle: string;
  title: string;
  items: MenuLink[];
}

export interface PaymentBadge {
  key: string;
  name: string;
  logo: string;
}

export interface PageGroup {
  key: string;
  title: string;
  sections: Section[];
}

export interface ThemeRef {
  layoutKey: string;
  layoutVersion: string;
  designTokens: DesignTokens;
}

export interface PlatformSummary {
  scid: string;
  name: string;
  subdomain: string;
  logoUrl?: string | null;
  locale: string;
  defaultLocale: string;
  locales: string[];
  direction: 'rtl' | 'ltr';
  branded?: boolean;
  legalPages?: LegalLink[];
  guardians?: boolean;
  catalogSize?: number;
}

export interface LegalLink {
  key: string;
  title: string;
  href: string;
}

export interface StudentSummary {
  fullname: string;
  displayName?: string | null;
  avatarUrl?: string | null;
}

export interface PageData {
  key: string;
  title: string;
  slug: string;
  sections: Section[];
  seo?: {
    title?: string | null;
    description?: string | null;
    image?: string | null;
  };
}

export interface RenderedPage {
  platform: PlatformSummary;
  theme: ThemeRef;
  page: PageData;
  groups: PageGroup[];
  groupsOrder: string[];
  remembered?: boolean;
  previewEnded?: boolean;
}
