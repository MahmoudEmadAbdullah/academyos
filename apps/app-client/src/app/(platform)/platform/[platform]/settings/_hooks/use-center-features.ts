"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

const CENTER_FEATURES = `query CenterFeatures { platform { platform { disabledFeatures } } }`;
const SET_CENTER_FEATURE = `mutation SetCenterFeature($feature: ApiCenterFeature!, $enabled: Boolean!) { setCenterFeature(feature: $feature, enabled: $enabled) { success message } }`;

export const CENTER_FEATURES_KEYS = ["ATTENDANCE", "GUARDIANS"] as const;
export type CenterFeature = (typeof CENTER_FEATURES_KEYS)[number];

export function useCenterFeatures() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["center-features", subdomain],
    queryFn: () =>
      fetchQuery<{ platform: { platform: { disabledFeatures: CenterFeature[] | null } } }>({ query: CENTER_FEATURES }).then(
        (data) => new Set(data.platform.platform.disabledFeatures ?? []),
      ),
  });
}

export function useSetCenterFeature() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  return useMutation({
    mutationFn: ({ feature, enabled }: { feature: CenterFeature; enabled: boolean }) => fetchQuery({ query: SET_CENTER_FEATURE, variables: { feature, enabled } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["center-features", subdomain] }),
  });
}
