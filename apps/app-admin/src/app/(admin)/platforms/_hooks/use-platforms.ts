"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAdmin } from "@/components/providers/components/admin.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import type { DateRange } from "@/components/custom/date-range-filter";

import { PLATFORM, PLATFORMS, SET_PLATFORM_INTERNAL, SET_PLATFORM_STATUS } from "../_graphql/platforms";
import type {
  EntitlementKind,
  EnumKey,
  PlatformStatus as PlatformStatusEnum,
} from "@academyos/enums";

type Localized = { ar: string; en: string };
type Person = { _id: string; fullname: string; email: string | null; phone: string | null };

export type PlatformStatus = EnumKey<typeof PlatformStatusEnum>;
export const PLATFORM_STATUSES: PlatformStatus[] = ["ACTIVE", "SUSPENDED"];

export type PlatformSubscription = { planKey: string; planName: Localized; state: "paid" | "trial" | "expired"; endsAt: string; daysLeft: number };

export type PlatformRow = {
  _id: string;
  name: string;
  subdomain: string;
  url: string;
  status: PlatformStatus;
  internal: boolean | null;
  createdAt: string | null;
  logo: { fileUrl: string | null } | null;
  owner: Person | null;
  settings: { country: { name: string } | null; currency: { currencyCode: string } | null };
};

type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

export const PLATFORMS_PAGE_SIZE = 20;

export function usePlatforms(page: number, search: string, range: DateRange, internalOnly: boolean) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["platforms", "list", page, search, range.from, range.to, internalOnly],
    queryFn: () =>
      fetchQuery<{ platforms: { data: PlatformRow[]; pagination: Pagination } }>({
        query: PLATFORMS,
        variables: {
          input: {
            page,
            limit: PLATFORMS_PAGE_SIZE,
            search: search || undefined,
            from: range.from || undefined,
            to: range.to || undefined,
            internal: internalOnly ? true : undefined,
          },
        },
      }).then((data) => data.platforms),
    placeholderData: (previous) => previous,
  });
}

export type PlatformUsage = { key: string; kind: EnumKey<typeof EntitlementKind>; group: string; enabled: boolean | null; limit: number | null; used: number | null; label: Localized };

export type PlatformDetail = {
  platform: Omit<PlatformRow, "internal" | "logo"> & { description: string | null };
  domains: { _id: string; domain: string; verified: boolean; enabled: boolean; primary: boolean; ssl: boolean }[];
  members: { _id: string; status: string; acceptedAt: string | null; user: Person; role: { _id: string; key: string | null; title: string } }[];
  membersTotal: number;
  languages: { _id: string; locale: string; isDefault: boolean; published: boolean; language: { code: string; title: string; nativeName: string } }[];
  media: { usedBytes: number; quotaBytes: number | null; files: number };
  billing: {
    state: string;
    active: boolean;
    planKey: string | null;
    startsAt: string | null;
    endsAt: string | null;
    ownerBalanceMinor: number;
    entitlements: PlatformUsage[];
    overrides: { key: string; enabled: boolean | null; limit: number | null; reason: string; expiresAt: string | null }[];
  } | null;
};

export function usePlatform(id: string) {
  const fetchQuery = useFetch();
  const billing = useAdmin().can("BILLING_READ");
  return useQuery({
    queryKey: ["platforms", "detail", id, billing],
    queryFn: () =>
      fetchQuery<{
        platform: { platform: PlatformDetail["platform"] };
        platformDomains: { data: PlatformDetail["domains"] };
        platformMembers: { data: PlatformDetail["members"]; pagination: { totalItems: number } };
        platformLanguages: { data: PlatformDetail["languages"] };
        platformMediaUsage: { usage: PlatformDetail["media"] };
        platformBilling?: { billing: NonNullable<PlatformDetail["billing"]> };
      }>({ query: PLATFORM, variables: { id, billing } }).then(
        (data): PlatformDetail => ({
          platform: data.platform.platform,
          domains: data.platformDomains.data,
          members: data.platformMembers.data,
          membersTotal: data.platformMembers.pagination.totalItems,
          languages: data.platformLanguages.data,
          media: data.platformMediaUsage.usage,
          billing: data.platformBilling?.billing ?? null,
        }),
      ),
  });
}

export function useSetPlatformStatus() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { platform: string; status: PlatformStatus }) => fetchQuery({ query: SET_PLATFORM_STATUS, variables: { input } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["platforms"] });
      void queryClient.invalidateQueries({ queryKey: ["users", "platforms"] });
    },
  });
}

export function useSetPlatformInternal() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { platform: string; internal: boolean }) => fetchQuery({ query: SET_PLATFORM_INTERNAL, variables: { input } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["platforms", "list"] }),
  });
}
