"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { DateRange } from "@/components/custom/date-range-filter";
import { useFetch } from "@/hooks/core/use-fetch";

import ADJUST_WALLET from "../_graphql/adjust-wallet";
import SET_USER_INTERNAL from "../_graphql/set-user-internal";
import SET_PLATFORM_STATUS from "../_graphql/set-platform-status";
import START_IMPERSONATION from "../_graphql/start-impersonation";
import USER_PLATFORMS from "../_graphql/user-platforms";
import USERS from "../_graphql/users";

export type UserUtm = Record<"source" | "medium" | "campaign" | "content" | "term" | "adset", string | null>;

export type ListedUser = {
  _id: string;
  fullname: string;
  avatarUrl: string | null;
  email: string | null;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  blocked: boolean;
  isAdmin: boolean;
  internal: boolean;
  platforms: number;
  provider: string | null;
  registerSource: string | null;
  utm: UserUtm | null;
  balanceMinor: number | null;
  createdAt: string | null;
  lastSeen: string | null;
};

type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

export const USERS_PAGE_SIZE = 20;

export function useUsers(page: number, search: string, range: DateRange, internalOnly = false) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["users", "list", page, search, range.from, range.to, internalOnly],
    queryFn: () =>
      fetchQuery<{ users: { data: ListedUser[]; pagination: Pagination } }>({
        query: USERS,
        variables: { input: { page, limit: USERS_PAGE_SIZE, search: search || undefined, from: range.from || undefined, to: range.to || undefined, internal: internalOnly ? true : undefined } },
      }).then((data) => data.users),
    placeholderData: (previous) => previous,
  });
}

export function useSetUserInternal() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { user: string; internal: boolean }) => fetchQuery({ query: SET_USER_INTERNAL, variables: { input } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users", "list"] }),
  });
}

export function useAddBalance() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { user: string; amountMinor: number; note: string }) =>
      fetchQuery<{ adjustWallet: { balanceMinor: number } }>({ query: ADJUST_WALLET, variables: { input } }).then((data) => data.adjustWallet),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users", "list"] }),
  });
}

export type UserPlatform = { _id: string; name: string; subdomain: string; url: string; status: "ACTIVE" | "SUSPENDED"; createdAt: string | null };

export function useUserPlatforms(userId: string | null, enabled: boolean) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["users", "platforms", userId],
    enabled: Boolean(userId) && enabled,
    queryFn: () =>
      fetchQuery<{ platforms: { data: UserPlatform[] } }>({ query: USER_PLATFORMS, variables: { input: { owner: userId, limit: 50 } } }).then(
        (data) => data.platforms.data,
      ),
  });
}

export function useSetPlatformStatus() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { platform: string; status: UserPlatform["status"] }) => fetchQuery({ query: SET_PLATFORM_STATUS, variables: { input } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users", "platforms"] }),
  });
}

export function useStartImpersonation() {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (input: { platform: string; reason: string }) =>
      fetchQuery<{ startPlatformImpersonation: { url: string; expiresAt: string } }>({ query: START_IMPERSONATION, variables: { input } }).then(
        (data) => data.startPlatformImpersonation,
      ),
  });
}
