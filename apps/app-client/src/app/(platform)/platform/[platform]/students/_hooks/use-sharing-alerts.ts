"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { PlatformAccountStatus } from "@/lib/types/platforms";

import SHARING_ALERTS from "../_graphql/queries/sharing-alerts";
import DISMISS_SHARING_ALERT from "../_graphql/mutations/dismiss-sharing-alert";
import type { EnumKey, SharingReason as SharingReasonEnum } from "@academyos/enums";

export type SharingReason = EnumKey<typeof SharingReasonEnum>;

export type SharingAlert = {
  _id: string;
  day: string;
  reasons: SharingReason[];
  cities: string[];
  devices: number;
  student: { _id: string; name: string | null; phone: string | null; status: PlatformAccountStatus | null } | null;
  dismissedAt: string | null;
  updatedAt: string;
};

type SharingAlertsPage = { alerts: SharingAlert[]; open: number; total: number; page: number; pages: number };

export function useSharingAlerts(filter: { includeDismissed: boolean; page: number }, options: { enabled?: boolean } = {}) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["sharing-alerts", subdomain, filter.includeDismissed, filter.page],
    enabled: options.enabled ?? true,
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ sharingAlerts: SharingAlertsPage }>({ query: SHARING_ALERTS, variables: filter }).then((data) => data.sharingAlerts),
  });
}

export function useDismissSharingAlert() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (id: string) => fetchQuery({ query: DISMISS_SHARING_ALERT, variables: { id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sharing-alerts", subdomain] }),
  });
}
