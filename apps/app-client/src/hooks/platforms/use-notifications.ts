"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";

import { useFetch } from "@/hooks/core/use-fetch";
import { useShellQuery } from "@/hooks/core/use-shell-query";
import { notificationsKey, type NotificationScope, shellQueries } from "@/lib/queries/shell-queries";
import type { EnumValue, NotificationUrgency } from "@academyos/enums";

export { notificationsKey, type NotificationScope };

const FIELDS = `items { _id type title body link urgency readAt createdAt }`;

const DOCUMENTS = {
  platform: {
    list: `query Notifications($before: String) { notifications(before: $before) { success unread hasMore ${FIELDS} } }`,
    unread: `query UnreadNotifications { unreadNotifications { success unread } }`,
    mark: `mutation MarkNotificationsRead($input: ApiMarkNotificationsReadInput!) { markNotificationsRead(input: $input) { success unread } }`,
  },
  account: {
    list: `query AccountNotifications($before: String) { accountNotifications(before: $before) { success unread hasMore ${FIELDS} } }`,
    unread: `query AccountUnreadNotifications { accountUnreadNotifications { success unread } }`,
    mark: `mutation MarkAccountNotificationsRead($input: ApiMarkNotificationsReadInput!) { markAccountNotificationsRead(input: $input) { success unread } }`,
  },
} as const;

const FIELD = {
  platform: { list: "notifications", unread: "unreadNotifications", mark: "markNotificationsRead" },
  account: { list: "accountNotifications", unread: "accountUnreadNotifications", mark: "markAccountNotificationsRead" },
} as const;

export type AppNotification = {
  _id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  urgency: EnumValue<typeof NotificationUrgency>;
  readAt: string | null;
  createdAt: string;
};

type Page = { unread: number; hasMore: boolean; items: AppNotification[] };

export function useUnreadNotifications(scope: NotificationScope) {
  const locale = useLocale();
  return useShellQuery(shellQueries.unreadNotifications(scope, locale), { refetchInterval: 300_000 });
}

export function useNotifications(scope: NotificationScope, enabled: boolean) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const locale = useLocale();

  return useInfiniteQuery({
    queryKey: [...notificationsKey(scope, locale), "list"],
    enabled,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
      const page = await fetchQuery<Record<string, Page>>({ query: DOCUMENTS[scope.kind].list, variables: { before: pageParam } }).then(
        (data) => data[FIELD[scope.kind].list],
      );
      queryClient.setQueryData([...notificationsKey(scope, locale), "unread"], page.unread);
      return page;
    },
    getNextPageParam: (last) => (last.hasMore ? (last.items.at(-1)?._id ?? null) : null),
  });
}

export function useMarkNotificationsRead(scope: NotificationScope) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const locale = useLocale();

  return useMutation({
    mutationFn: (input: { ids: string[] } | { all: true }) =>
      fetchQuery<Record<string, { unread: number }>>({ query: DOCUMENTS[scope.kind].mark, variables: { input } }).then(
        (data) => data[FIELD[scope.kind].mark].unread,
      ),
    onSuccess: (unread, input) => {
      queryClient.setQueryData([...notificationsKey(scope, locale), "unread"], unread);
      const now = new Date().toISOString();
      const marked = "ids" in input ? new Set(input.ids) : null;
      queryClient.setQueryData<{ pages: Page[]; pageParams: unknown[] }>([...notificationsKey(scope, locale), "list"], (current) =>
        current
          ? {
              ...current,
              pages: current.pages.map((page) => ({
                ...page,
                items: page.items.map((item) => (!item.readAt && (!marked || marked.has(item._id)) ? { ...item, readAt: now } : item)),
              })),
            }
          : current,
      );
    },
  });
}
