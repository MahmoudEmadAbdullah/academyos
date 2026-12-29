export interface RenderedPlatform {
  scid: string;
  name: string;
  subdomain: string;
  logoUrl: string | null;
  locale: string;
  defaultLocale: string;
  locales: string[];
  direction: 'rtl' | 'ltr';
  branded: boolean;
  catalogSize: number;
  legalPages: { key: string; title: string; href: string }[];
  guardians: boolean;
}

export interface RenderedTheme {
  layoutKey: string;
  layoutVersion: string;
  designTokens: Record<string, unknown>;
}

export interface RenderedBlock {
  id: string;
  type: string;
  settings: Record<string, unknown>;
  resolved?: Record<string, unknown>;
}

export interface RenderedCourseCard {
  id: string;
  title: string;
  slug: string;
  href: string;
  description: string | null;
  cover: string | null;
  access: string;
  lessons: number;
  durationSec: number;
  certificate: boolean;
  rating: { average: number | null; count: number };
  instructors: { id: string; name: string; slug: string; href: string; photo: string | null }[];
  categories: { id: string; name: string; shortName: string; slug: string; href: string }[];
  price: {
    amountMinor: number;
    listAmountMinor: number;
    earlyEndsAt: string | null;
    currency: string;
    durationDays: number | null;
  } | null;
}

export interface RenderedPlanCard {
  id: string;
  title: string;
  scope: string;
  priceMinor: number;
  listPriceMinor: number;
  earlyEndsAt: string | null;
  currency: string | null;
  durationDays: number | null;
  courses: { id: string; title: string; slug: string; href: string }[];
  checkoutHref: string | null;
}

export interface RenderedSection {
  id: string;
  widget: string;
  visible: boolean;
  settings: Record<string, unknown>;
  blocks: RenderedBlock[];
  resolved?: Record<string, unknown>;
}

export interface RenderedGroup {
  key: string;
  title: string;
  sections: RenderedSection[];
}

export interface RenderedPageBody {
  key: string;
  title: string;
  slug: string;
  sections: RenderedSection[];
  seo: {
    title: string | null;
    description: string | null;
    image: string | null;
  };
}

export interface RenderedPage {
  platform: RenderedPlatform;
  theme: RenderedTheme;
  page: RenderedPageBody;
  groups: RenderedGroup[];
  groupsOrder: string[];
}

export interface RenderedCategoryCard {
  id: string;
  slug: string;
  href: string;
  name: string;
  shortName: string;
  description: string | null;
  icon: string | null;
  cover: string | null;
  courses: number;
}

export interface RenderedCategoryGroup extends RenderedCategoryCard {
  children: RenderedCategoryCard[];
}

export interface RenderedInstructorCard {
  id: string;
  slug: string;
  href: string;
  name: string;
  title: string | null;
  bio: string | null;
  photo: string | null;
  subjects: string[];
  courses: number;
  rating: { average: number | null; count: number };
}
