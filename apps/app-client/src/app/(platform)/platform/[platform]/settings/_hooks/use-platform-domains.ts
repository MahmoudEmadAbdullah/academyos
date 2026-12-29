"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { PlatformDomain } from "@/lib/types/platforms";

type DomainResult = {
  success: boolean;
  message: string;
  domain?: PlatformDomain;
};

import ADD_DOMAIN from "../_graphql/mutations/add-domain";
import REMOVE_DOMAIN from "../_graphql/mutations/remove-domain";
import SET_PRIMARY_DOMAIN from "../_graphql/mutations/set-primary-domain";
import TOGGLE_DOMAIN from "../_graphql/mutations/toggle-domain";
import VERIFY_DOMAIN from "../_graphql/mutations/verify-domain";
import PLATFORM_DOMAINS from "../_graphql/queries/platform-domains";

export function usePlatformDomains() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-domains", subdomain],
    queryFn: () =>
      fetchQuery<{ platformDomains: { data: PlatformDomain[] } }>({
        query: PLATFORM_DOMAINS,
      }).then((data) => data.platformDomains.data),
  });
}

export function useAddDomain() {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (domain: string) =>
      fetchQuery<{ addPlatformDomain: DomainResult }>({
        query: ADD_DOMAIN,
        variables: { domain },
      }).then((data) => data.addPlatformDomain),
  });
}

export function useVerifyDomain() {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (id: string) =>
      fetchQuery<{ verifyPlatformDomain: DomainResult }>({
        query: VERIFY_DOMAIN,
        variables: { id },
      }).then((data) => data.verifyPlatformDomain),
  });
}

export function useSetPrimaryDomain() {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (id: string) =>
      fetchQuery<{ setPrimaryPlatformDomain: DomainResult }>({
        query: SET_PRIMARY_DOMAIN,
        variables: { id },
      }).then((data) => data.setPrimaryPlatformDomain),
  });
}

export function useToggleDomain() {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (input: { domain: string; enabled: boolean }) =>
      fetchQuery<{ togglePlatformDomain: DomainResult }>({
        query: TOGGLE_DOMAIN,
        variables: { input },
      }).then((data) => data.togglePlatformDomain),
  });
}

export function useRemoveDomain() {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (id: string) =>
      fetchQuery<{ removePlatformDomain: DomainResult }>({
        query: REMOVE_DOMAIN,
        variables: { id },
      }).then((data) => data.removePlatformDomain),
  });
}
