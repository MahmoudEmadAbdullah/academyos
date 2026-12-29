import type { PlatformSubscription, Wallet } from "@/hooks/billing/billing.types";
import MY_WALLET from "@/hooks/billing/_graphql/my-wallet";
import PLATFORM_SUBSCRIPTION from "@/hooks/billing/_graphql/platform-subscription";
import type { OrdersSummary } from "@/lib/types/commerce";
import type { PlatformAction } from "@/lib/types/platforms";
import ORDERS_SUMMARY from "@/app/(platform)/platform/[platform]/payments/_graphql/queries/orders-summary";

export type ShellQuery<T> = {
  queryKey: readonly unknown[];
  document: string;
  select: (data: never) => T;
  action: PlatformAction | null;
};

const define = <T, D>(query: { queryKey: readonly unknown[]; document: string; select: (data: D) => T; action: PlatformAction | null }) =>
  query as unknown as ShellQuery<T>;

export const PLATFORM_NAV_COUNTS = `
  query PlatformNavCounts {
    platformNavCounts { success counts { paymentsReview courseReviews sharingAlerts paperReview guardianRequests cashCloses } }
  }
`;

export type NavCounts = {
  paymentsReview: number | null;
  courseReviews: number | null;
  sharingAlerts: number | null;
  paperReview: number | null;
  guardianRequests: number | null;
  cashCloses: number | null;
};

export const NAV_COUNTS_KEY = "nav-counts";

export const UNREAD_NOTIFICATIONS = {
  platform: `query UnreadNotifications { unreadNotifications { success unread } }`,
  account: `query AccountUnreadNotifications { accountUnreadNotifications { success unread } }`,
} as const;

export type NotificationScope = { kind: "platform"; subdomain: string } | { kind: "account" };

export const notificationsKey = (scope: NotificationScope, locale: string) =>
  ["notifications", scope.kind === "platform" ? scope.subdomain : "@account", locale] as const;

export const shellQueries = {
  subscription: (subdomain: string) =>
    define({
      queryKey: ["billing", "subscription", subdomain],
      document: PLATFORM_SUBSCRIPTION,
      select: (data: { platformSubscription: { subscription: PlatformSubscription } }) => data.platformSubscription.subscription,
      action: null,
    }),
  wallet: () =>
    define({
      queryKey: ["wallet", "balance"],
      document: MY_WALLET,
      select: (data: { myWallet: { wallet: Wallet } }) => data.myWallet.wallet,
      action: null,
    }),
  unreadNotifications: (scope: NotificationScope, locale: string) =>
    define({
      queryKey: [...notificationsKey(scope, locale), "unread"],
      document: UNREAD_NOTIFICATIONS[scope.kind],
      select: (data: Record<string, { unread: number }>) =>
        data[scope.kind === "platform" ? "unreadNotifications" : "accountUnreadNotifications"].unread,
      action: null,
    }),
  ordersSummary: (subdomain: string) =>
    define({
      queryKey: ["orders-summary", subdomain],
      document: ORDERS_SUMMARY,
      select: (data: { ordersSummary: { summary: OrdersSummary } }) => data.ordersSummary.summary,
      action: "PLATFORM_PAYMENTS_READ",
    }),
  navCounts: (subdomain: string) =>
    define({
      queryKey: [NAV_COUNTS_KEY, subdomain],
      document: PLATFORM_NAV_COUNTS,
      select: (data: { platformNavCounts: { counts: NavCounts } }) => data.platformNavCounts.counts,
      action: null,
    }),
};

export const PLATFORM_SHELL = (subdomain: string, locale: string): ShellQuery<unknown>[] => [
  shellQueries.subscription(subdomain),
  shellQueries.wallet(),
  shellQueries.unreadNotifications({ kind: "platform", subdomain }, locale),
  shellQueries.navCounts(subdomain),
];

export const ACCOUNT_SHELL = (locale: string): ShellQuery<unknown>[] => [
  shellQueries.wallet(),
  shellQueries.unreadNotifications({ kind: "account" }, locale),
];
