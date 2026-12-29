import {
  type TablerIcon,
  IconAffiliate,
  IconApps,
  IconBrandWhatsapp,
  IconSettings,
  IconPhoto,
  IconBrush,
  IconLayoutGrid,
  IconHome,
  IconLayoutDashboard,
  IconUser,
  IconUsers,
  IconId,
  IconWorldWww,
  IconLanguage,
  IconLanguageHiragana,
  IconAlertTriangle,
  IconSchool,
  IconNews,
  IconFolders,
  IconUserEdit,
  IconCertificate,
  IconUsersGroup,
  IconAddressBook,
  IconReceipt2,
  IconTag,
  IconClipboardCheck,
  IconCreditCard,
  IconListDetails,
  IconChartBar,
  IconChecklist,
  IconScan,
  IconUserHeart,
  IconCloudUpload,
  IconClipboardList,
  IconReportAnalytics,
  IconBooks,
  IconTicket,
  IconHeartbeat,
  IconShoppingCartX,
  IconBell,
  IconScale,
  IconMapPin,
  IconShieldCheck,
  IconShieldLock,
  IconFingerprint,
  IconCrown,
  IconWallet,
  IconMessageStar,
  IconCalendarEvent,
  IconDevices,
  IconBook2,
  IconUserCheck,
  IconCalendarTime,
  IconListCheck,
  IconReceipt,
  IconPencil,
  IconHistory,
  IconFileText,
  IconCash,
  IconCoins,
  IconBuildingBank,
  IconCashOff,
  IconRepeat,
  IconStack2,
} from "@easy-edu/icons";

import type { PlatformAction } from "@/lib/types/platforms";

import { AFFILIATE_ROUTE, HOME_ROUTE, PROFILE_ROUTE } from "./auth.constant";

export type NavItem = {
  href: string;
  labelKey: string;
  icon: TablerIcon;
  soon?: boolean;
  danger?: boolean;
  children?: NavItem[];
  selfLabelKey?: string;
  selfIcon?: TablerIcon;
  descriptionKey?: string;
  count?: "paymentsReview" | "courseReviews" | "sharingAlerts" | "paperReview" | "guardianRequests" | "cashCloses";
  action?: PlatformAction;
  exact?: boolean;
  anyAction?: PlatformAction[];
};

export const SCOPED_NAV = new Set([
  "",
  "/courses",
  "/courses/reviews",
  "/courses/schedule",
  "/students/attendance",
  "/students/attendance-sheets",
  "/exams",
  "/exams/banks",
  "/paper",
  "/paper/upload",
  "/paper/review",
  "/paper/reports",
  "/media",
  "/students",
  "/students/groups",
  "/courses/certificates",
  "/payments",
  "/payments/review",
  `/settings/notifications`,
]);

export function navOwner(items: NavItem[], pathname: string, toUrl: (href: string) => string): string | undefined {
  let owner: string | undefined;
  let length = -1;
  for (const item of items.flatMap((entry) => [entry, ...(entry.children ?? [])])) {
    const url = toUrl(item.href);
    const hit = item.href === "" || item.exact ? pathname === url : pathname === url || pathname.startsWith(`${url}/`);
    if (hit && url.length > length) {
      owner = item.href;
      length = url.length;
    }
  }
  return owner;
}

export function visibleNav(items: NavItem[], can: (action: PlatformAction) => boolean, scoped = false): NavItem[] {
  const allowed = (item: NavItem) =>
    (!scoped || SCOPED_NAV.has(item.href)) && (item.anyAction ? item.anyAction.some(can) : !item.action || can(item.action));
  return items.flatMap((item) => {
    const children = item.children?.filter(allowed);
    if (allowed(item)) return [children ? { ...item, children } : item];
    if (!children?.length) return [];
    const [first, ...rest] = children;
    return [{ ...item, href: first.href, action: first.action, selfLabelKey: first.labelKey, selfIcon: first.icon, children: rest }];
  });
}

export const ACCOUNT_NAV: NavItem[] = [
  { href: HOME_ROUTE, labelKey: "platforms", icon: IconLayoutGrid },
  { href: PROFILE_ROUTE, labelKey: "profile", icon: IconUser },
  { href: AFFILIATE_ROUTE, labelKey: "affiliate", icon: IconAffiliate },
];

export const PLATFORM_NAV: NavItem[] = [
  {
    href: "",
    labelKey: "home",
    selfLabelKey: "overview",
    selfIcon: IconLayoutDashboard,
    descriptionKey: "groupDesc.home",
    icon: IconHome,
    children: [{ href: "/analytics", labelKey: "analytics", icon: IconChartBar, action: "PLATFORM_ANALYTICS_READ" }],
  },
  {
    href: "/courses",
    labelKey: "learning",
    selfLabelKey: "courses",
    selfIcon: IconBook2,
    descriptionKey: "groupDesc.learning",
    icon: IconSchool,
    action: "PLATFORM_COURSES_READ",
    count: "courseReviews",
    children: [
      { href: "/courses/instructors", labelKey: "coursesNav.instructors", icon: IconUsers, action: "PLATFORM_COURSES_READ" },
      { href: "/courses/reviews", labelKey: "coursesNav.reviews", icon: IconMessageStar, count: "courseReviews", action: "PLATFORM_REVIEWS_READ" },
      { href: "/courses/certificates", labelKey: "coursesNav.certificates", icon: IconCertificate },
    ],
  },
  {
    href: "/students",
    labelKey: "students",
    selfLabelKey: "studentsNav.all",
    selfIcon: IconUserCheck,
    descriptionKey: "groupDesc.students",
    icon: IconUsers,
    action: "PLATFORM_STUDENTS_READ",
    children: [
      { href: "/students/groups", labelKey: "studentsNav.groups", icon: IconUsersGroup },
      { href: "/students/roster", labelKey: "studentsNav.roster", icon: IconAddressBook },
      { href: "/students/subscriptions", labelKey: "studentsNav.subscriptions", icon: IconRepeat, action: "PLATFORM_TUITION_COLLECT" },
      { href: "/students/attendance", labelKey: "scheduleNav.attendance", icon: IconListCheck, action: "PLATFORM_ATTENDANCE_READ" },
      { href: "/students/attendance-sheets", labelKey: "scheduleNav.sheets", icon: IconFileText, action: "PLATFORM_ATTENDANCE_READ" },
      { href: "/students/guardians", labelKey: "studentsNav.guardians", icon: IconUserHeart, count: "guardianRequests" },
      { href: "/students/cards", labelKey: "studentsNav.cards", icon: IconId },
      { href: "/students/at-risk", labelKey: "studentsNav.atRisk", icon: IconHeartbeat },
    ],
  },
  {
    href: "/courses/schedule",
    labelKey: "scheduleGroup",
    selfLabelKey: "scheduleNav.sessions",
    selfIcon: IconCalendarTime,
    descriptionKey: "groupDesc.schedule",
    icon: IconCalendarEvent,
    action: "PLATFORM_SCHEDULE_READ",
    children: [
      { href: "/courses/schedule/terms", labelKey: "scheduleNav.terms", icon: IconHistory, action: "PLATFORM_SCHEDULE_READ" },
      { href: "/courses/schedule/rooms", labelKey: "scheduleNav.rooms", icon: IconMapPin, action: "PLATFORM_SETTINGS_READ" },
    ],
  },
  {
    href: "/exams",
    labelKey: "assessments",
    selfLabelKey: "assessmentsAll",
    selfIcon: IconPencil,
    descriptionKey: "groupDesc.exams",
    icon: IconChecklist,
    action: "PLATFORM_EXAMS_READ",
    count: "paperReview",
    children: [
      { href: "/exams/banks", labelKey: "examsNav.banks", icon: IconBooks, action: "PLATFORM_EXAMS_READ" },
      { href: "/paper", labelKey: "paper", icon: IconScan, action: "PLATFORM_EXAMS_READ" },
      { href: "/paper/upload", labelKey: "paperNav.upload", icon: IconCloudUpload, action: "PLATFORM_EXAMS_SCAN" },
      { href: "/paper/review", labelKey: "paperNav.review", icon: IconClipboardList, count: "paperReview", action: "PLATFORM_EXAMS_READ" },
      { href: "/paper/reports", labelKey: "paperNav.reports", icon: IconReportAnalytics, action: "PLATFORM_EXAMS_READ" },
    ],
  },
  {
    href: "/payments",
    labelKey: "payments",
    selfLabelKey: "paymentsNav.orders",
    selfIcon: IconReceipt,
    descriptionKey: "groupDesc.payments",
    icon: IconReceipt2,
    action: "PLATFORM_PAYMENTS_READ",
    count: "paymentsReview",
    children: [
      { href: "/payments/review", labelKey: "paymentsNav.review", icon: IconClipboardCheck, count: "paymentsReview", action: "PLATFORM_PAYMENTS_READ" },
      { href: "/payments/recovery", labelKey: "paymentsNav.recovery", icon: IconShoppingCartX, action: "PLATFORM_PAYMENTS_READ" },
      { href: "/payments/reception", labelKey: "paymentsNav.reception", icon: IconCash, action: "PLATFORM_TUITION_COLLECT" },
      { href: "/payments/unpaid", labelKey: "paymentsNav.unpaid", icon: IconCashOff, action: "PLATFORM_TUITION_COLLECT" },
      { href: "/payments/cash", labelKey: "paymentsNav.cash", icon: IconBuildingBank, count: "cashCloses", action: "PLATFORM_TUITION_COLLECT" },
      { href: "/payments/report", labelKey: "paymentsNav.report", icon: IconChartBar, action: "PLATFORM_TUITION_MANAGE" },
      { href: "/courses/offers", labelKey: "coursesNav.offers", icon: IconTag, action: "PLATFORM_OFFERS_READ" },
      { href: "/courses/coupons", labelKey: "coursesNav.coupons", icon: IconTicket, action: "PLATFORM_OFFERS_READ" },
      { href: "/payments/plans", labelKey: "paymentsNav.plans", icon: IconStack2, action: "PLATFORM_TUITION_MANAGE" },
      { href: "/payments/tuition", labelKey: "paymentsNav.tuition", icon: IconCoins, action: "PLATFORM_TUITION_MANAGE" },
    ],
  },
  {
    href: "/students/sharing",
    labelKey: "protection",
    selfLabelKey: "studentsNav.sharing",
    selfIcon: IconDevices,
    descriptionKey: "groupDesc.protection",
    icon: IconShieldCheck,
    action: "PLATFORM_STUDENTS_READ",
    count: "sharingAlerts",
    children: [{ href: "/students/leak", labelKey: "studentsNav.leak", icon: IconFingerprint }],
  },
  {
    href: "/theme",
    labelKey: "site",
    selfLabelKey: "theme",
    selfIcon: IconBrush,
    descriptionKey: "groupDesc.site",
    icon: IconWorldWww,
    action: "PLATFORM_THEME_READ",
    children: [
      { href: "/theme/menus", labelKey: "themeNav.menus", icon: IconListDetails, action: "PLATFORM_THEME_READ" },
      { href: "/blog", labelKey: "blog", icon: IconNews, action: "PLATFORM_BLOG_READ" },
      { href: "/blog/categories", labelKey: "siteNav.blogCategories", icon: IconFolders, action: "PLATFORM_BLOG_READ" },
      { href: "/blog/authors", labelKey: "siteNav.blogAuthors", icon: IconUserEdit, action: "PLATFORM_BLOG_READ" },
      { href: "/media", labelKey: "media", icon: IconPhoto, action: "PLATFORM_MEDIA_READ" },
    ],
  },
  { href: "/billing", labelKey: "billing", icon: IconCrown },
  { href: "/wallet", labelKey: "wallet", icon: IconWallet },
];

export type AppsCategory = {
  labelKey: string | null;
  items: NavItem[];
};

export const APPS_NAV: AppsCategory[] = [
  {
    labelKey: null,
    items: [{ href: "/apps", labelKey: "appsNav.all", icon: IconApps, exact: true, anyAction: ["PLATFORM_PAYMENTS_WRITE", "PLATFORM_WHATSAPP_READ", "PLATFORM_SCHEDULE_READ"] }],
  },
  {
    labelKey: "appsNav.payments",
    items: [{ href: "/payments/methods", labelKey: "paymentsNav.methods", icon: IconCreditCard, action: "PLATFORM_PAYMENTS_WRITE" }],
  },
  {
    labelKey: "appsNav.messaging",
    items: [{ href: "/apps/whatsapp", labelKey: "appsNav.whatsapp", icon: IconBrandWhatsapp, action: "PLATFORM_WHATSAPP_READ" }],
  },
];

export const SETTINGS_ROOT = "/settings";

export const SETTINGS_ITEM: NavItem = {
  href: SETTINGS_ROOT,
  labelKey: "settings",
  icon: IconSettings,
};

export const SETTINGS_NAV: NavItem[] = [
  { href: `${SETTINGS_ROOT}/general`, labelKey: "settingsNav.general", icon: IconId, action: "PLATFORM_SETTINGS_READ" },
  { href: `${SETTINGS_ROOT}/domains`, labelKey: "settingsNav.domains", icon: IconWorldWww, action: "PLATFORM_DOMAINS_READ" },
  { href: `${SETTINGS_ROOT}/languages`, labelKey: "settingsNav.languages", icon: IconLanguage, action: "PLATFORM_LANGUAGES_READ" },
  { href: `${SETTINGS_ROOT}/translations`, labelKey: "settingsNav.translations", icon: IconLanguageHiragana, action: "PLATFORM_LANGUAGES_READ" },
  { href: `${SETTINGS_ROOT}/notifications`, labelKey: "settingsNav.notifications", icon: IconBell },
  { href: `${SETTINGS_ROOT}/legal`, labelKey: "settingsNav.legal", icon: IconScale, action: "PLATFORM_LEGAL_READ" },
  { href: `${SETTINGS_ROOT}/team`, labelKey: "settingsNav.team", icon: IconShieldLock, action: "PLATFORM_MEMBERS_READ" },
  { href: `${SETTINGS_ROOT}/danger`, labelKey: "settingsNav.danger", icon: IconAlertTriangle, danger: true, action: "PLATFORM_SETTINGS_WRITE" },
];
