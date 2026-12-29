"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";

import { useFetch } from "@/hooks/core/use-fetch";

const PREFERENCE_FIELDS = `preferences { type group name hint enabled locked }`;
const NOTIFICATION_PREFERENCES = `query NotificationPreferences { notificationPreferences { success ${PREFERENCE_FIELDS} } }`;
const SAVE_NOTIFICATION_PREFERENCES = `
  mutation SaveNotificationPreferences($disabled: [String!]!) {
    saveNotificationPreferences(disabled: $disabled) { success ${PREFERENCE_FIELDS} }
  }
`;

export type NotificationPreference = {
  type: string;
  group: "sales" | "learning" | "students" | "billing" | "assistant" | "community";
  name: string;
  hint: string;
  enabled: boolean;
  locked: boolean;
};

const keyOf = (locale: string) => ["notification-preferences", locale] as const;

export function useNotificationPreferences() {
  const fetchQuery = useFetch();
  const locale = useLocale();
  return useQuery({
    queryKey: keyOf(locale),
    queryFn: () =>
      fetchQuery<{ notificationPreferences: { preferences: NotificationPreference[] } }>({ query: NOTIFICATION_PREFERENCES }).then(
        (data) => data.notificationPreferences.preferences,
      ),
  });
}

export function useSaveNotificationPreferences() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const KEY = keyOf(useLocale());
  return useMutation({
    mutationFn: (disabled: string[]) =>
      fetchQuery<{ saveNotificationPreferences: { preferences: NotificationPreference[] } }>({
        query: SAVE_NOTIFICATION_PREFERENCES,
        variables: { disabled },
      }).then((data) => data.saveNotificationPreferences.preferences),
    onMutate: async (disabled) => {
      await queryClient.cancelQueries({ queryKey: KEY });
      const previous = queryClient.getQueryData<NotificationPreference[]>(KEY);
      queryClient.setQueryData<NotificationPreference[]>(KEY, (rows) => rows?.map((row) => ({ ...row, enabled: row.locked || !disabled.includes(row.type) })));
      return { previous };
    },
    onError: (_error, _disabled, context) => queryClient.setQueryData(KEY, context?.previous),
    onSuccess: (rows) => queryClient.setQueryData(KEY, rows),
  });
}
