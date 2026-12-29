import { type TablerIcon, IconNews, IconAffiliate, IconTargetArrow, IconSpeakerphone, IconMessages, IconFileText, IconHeadset, IconHelpCircle, IconSparkles, IconLayoutDashboard, IconPalette, IconReceipt2, IconSchool, IconUsers, IconUsersGroup } from "@easy-edu/icons";
import type { AdminScope as AdminScopeEnum, EnumKey } from "@academyos/enums";

export type AdminScope =
  EnumKey<typeof AdminScopeEnum>;

export type NavCountKey = "topUps" | "contactMessages" | "communityQueue" | "affiliatePayouts" | "affiliateReviews" | "crmOverdue";
export type NavCounts = Partial<Record<NavCountKey, number>>;

export type NavLeaf = {
  href: string;
  labelKey: string;
  scope?: AdminScope;
  count?: NavCountKey;
};

export type NavItem = { labelKey: string; icon: TablerIcon } & (
  | (Pick<NavLeaf, "href" | "scope" | "count"> & { children?: undefined })
  | { children: NavLeaf[]; href?: undefined }
);

export const ADMIN_NAV: NavItem[] = [
  { href: "/overview", labelKey: "overview", icon: IconLayoutDashboard },
  {
    labelKey: "section.users",
    icon: IconUsers,
    children: [
      { href: "/users/list", labelKey: "users", scope: "USERS_READ" },
      { href: "/users/internal", labelKey: "internalUsers", scope: "USERS_READ" },
    ],
  },
  {
    labelKey: "section.platforms",
    icon: IconSchool,
    children: [
      { href: "/platforms", labelKey: "platforms", scope: "PLATFORMS_READ" },
      { href: "/internal-platforms", labelKey: "internalPlatforms", scope: "PLATFORMS_READ" },
      { href: "/media-library", labelKey: "mediaLibrary", scope: "PLATFORMS_READ" },
      { href: "/domains", labelKey: "domains", scope: "PLATFORMS_READ" },
    ],
  },
  {
    labelKey: "section.themes",
    icon: IconPalette,
    children: [{ href: "/themes", labelKey: "themes", scope: "THEMES_READ" }],
  },
  {
    labelKey: "section.billing",
    icon: IconReceipt2,
    children: [
      { href: "/plans", labelKey: "plans", scope: "BILLING_READ" },
      { href: "/subscriptions", labelKey: "subscriptions", scope: "BILLING_READ" },
      { href: "/promo-codes", labelKey: "promoCodes", scope: "BILLING_READ" },
      { href: "/quota-packs", labelKey: "quotaPacks", scope: "BILLING_READ" },
      { href: "/top-ups", labelKey: "topUps", scope: "BILLING_READ", count: "topUps" },
      { href: "/payments", labelKey: "payments", scope: "BILLING_READ" },
    ],
  },
  {
    labelKey: "section.crm",
    icon: IconTargetArrow,
    children: [
      { href: "/crm/today", labelKey: "crmToday", scope: "CRM_READ", count: "crmOverdue" },
      { href: "/crm/contacts", labelKey: "crmContacts", scope: "CRM_READ" },
      { href: "/crm/pipeline", labelKey: "crmPipeline", scope: "CRM_READ" },
      { href: "/crm/reports", labelKey: "crmReports", scope: "CRM_READ" },
      { href: "/crm/team", labelKey: "crmTeam", scope: "CRM_READ" },
    ],
  },
  {
    labelKey: "section.marketing",
    icon: IconSpeakerphone,
    children: [
      { href: "/marketing/overview", labelKey: "marketingOverview", scope: "MARKETING_READ" },
      { href: "/marketing/campaigns", labelKey: "marketingCampaigns", scope: "MARKETING_READ" },
      { href: "/marketing/links", labelKey: "marketingLinks", scope: "MARKETING_READ" },
      { href: "/marketing/library", labelKey: "marketingLibrary", scope: "MARKETING_READ" },
      { href: "/marketing/signups", labelKey: "marketingSignups", scope: "MARKETING_READ" },
    ],
  },
  {
    labelKey: "section.affiliates",
    icon: IconAffiliate,
    children: [
      { href: "/affiliates/list", labelKey: "affiliates", scope: "AFFILIATES_READ" },
      { href: "/affiliates/payouts", labelKey: "affiliatePayouts", scope: "AFFILIATES_READ", count: "affiliatePayouts" },
      { href: "/affiliates/reviews", labelKey: "affiliateReviews", scope: "AFFILIATES_READ", count: "affiliateReviews" },
      { href: "/affiliates/settings", labelKey: "affiliateSettings", scope: "AFFILIATES_READ" },
      { href: "/legal/affiliate", labelKey: "affiliateTerms", scope: "SITE_READ" },
    ],
  },
  {
    labelKey: "section.atlas",
    icon: IconSparkles,
    children: [
      { href: "/atlas/overview", labelKey: "atlasOverview", scope: "ATLAS_READ" },
      { href: "/atlas/conversations", labelKey: "atlasConversations", scope: "ATLAS_READ" },
      { href: "/atlas/bans", labelKey: "atlasBans", scope: "ATLAS_READ" },
    ],
  },
  {
    labelKey: "section.support",
    icon: IconHeadset,
    children: [
      { href: "/support/messages", labelKey: "supportMessages", scope: "SUPPORT_READ", count: "contactMessages" },
      { href: "/support/channels", labelKey: "supportChannels", scope: "SUPPORT_READ" },
    ],
  },
  {
    labelKey: "section.community",
    icon: IconMessages,
    children: [
      { href: "/community/overview", labelKey: "communityOverview", scope: "COMMUNITY_READ" },
      { href: "/community/queue", labelKey: "communityQueue", scope: "COMMUNITY_READ", count: "communityQueue" },
      { href: "/community/content", labelKey: "communityContent", scope: "COMMUNITY_READ" },
      { href: "/community/members", labelKey: "communityMembers", scope: "COMMUNITY_READ" },
      { href: "/community/settings", labelKey: "communitySettings", scope: "COMMUNITY_READ" },
    ],
  },
  {
    labelKey: "section.blog",
    icon: IconNews,
    children: [
      { href: "/blog", labelKey: "blogPosts", scope: "BLOG_READ" },
      { href: "/blog/categories", labelKey: "blogCategories", scope: "BLOG_READ" },
      { href: "/blog/authors", labelKey: "blogAuthors", scope: "BLOG_READ" },
    ],
  },
  {
    labelKey: "section.site",
    icon: IconFileText,
    children: [
      { href: "/legal/privacy", labelKey: "privacyPolicy", scope: "SITE_READ" },
      { href: "/legal/terms", labelKey: "termsOfUse", scope: "SITE_READ" },
    ],
  },
  {
    labelKey: "section.faq",
    icon: IconHelpCircle,
    children: [
      { href: "/faq/questions", labelKey: "faqQuestions", scope: "BILLING_READ" },
      { href: "/faq/categories", labelKey: "faqCategories", scope: "BILLING_READ" },
    ],
  },
  {
    labelKey: "section.team",
    icon: IconUsersGroup,
    children: [
      { href: "/admins", labelKey: "admins", scope: "ADMIN_MANAGEMENT_READ" },
      { href: "/roles", labelKey: "roles", scope: "ADMIN_MANAGEMENT_READ" },
      { href: "/support-sessions", labelKey: "supportSessions", scope: "ADMIN_MANAGEMENT_READ" },
    ],
  },
];

export type NavPage = NavLeaf & { icon: TablerIcon; sectionKey: string | null };

export const ADMIN_PAGES: NavPage[] = ADMIN_NAV.flatMap((item): NavPage[] =>
  item.children
    ? item.children.map((child) => ({ ...child, icon: item.icon, sectionKey: item.labelKey }))
    : [{ href: item.href, labelKey: item.labelKey, scope: item.scope, count: item.count, icon: item.icon, sectionKey: null }],
);
