"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import { ADMIN_DOMAIN_FILTERS as DOMAIN_FILTERS } from "@academyos/constants";

export { DOMAIN_FILTERS };

const DOMAINS = `
  query Domains($input: AdminFindDomainsInput) {
    domains(input: $input) {
      data { _id scid domain verified enabled primary ssl verifiedAt createdAt platform { _id name subdomain } }
      counts { all verified unverified enabled ssl primary }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

const VERIFY_DOMAIN = `mutation VerifyDomain($domain: ID!) { verifyDomain(domain: $domain) { success message domain { _id verified } } }`;
const TOGGLE_DOMAIN = `mutation ToggleDomain($input: AdminToggleDomainInput!) { toggleDomain(input: $input) { success message domain { _id enabled } } }`;
const REMOVE_DOMAIN = `mutation RemoveDomain($domain: ID!) { removeDomain(domain: $domain) { success message } }`;

export type DomainFilter = (typeof DOMAIN_FILTERS)[number];

export type DomainRow = {
  _id: string;
  scid: string | null;
  domain: string;
  verified: boolean;
  enabled: boolean;
  primary: boolean;
  ssl: boolean;
  verifiedAt: string | null;
  createdAt: string | null;
  platform: { _id: string; name: string; subdomain: string } | null;
};

type Counts = Record<"all" | "verified" | "unverified" | "enabled" | "ssl" | "primary", number>;
type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

export const DOMAINS_PAGE_SIZE = 20;

export function useDomains(page: number, filter: DomainFilter | null, search: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["domains", "list", page, filter, search],
    queryFn: () =>
      fetchQuery<{ domains: { data: DomainRow[]; counts: Counts; pagination: Pagination } }>({
        query: DOMAINS,
        variables: { input: { page, limit: DOMAINS_PAGE_SIZE, filter: filter ?? undefined, search: search || undefined } },
      }).then((data) => data.domains),
    placeholderData: (previous) => previous,
  });
}

export function useDomainActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["domains"] });
  return {
    verify: useMutation({ mutationFn: (domain: string) => fetchQuery({ query: VERIFY_DOMAIN, variables: { domain } }), onSuccess }),
    toggle: useMutation({ mutationFn: (input: { domain: string; enabled: boolean }) => fetchQuery({ query: TOGGLE_DOMAIN, variables: { input } }), onSuccess }),
    remove: useMutation({ mutationFn: (domain: string) => fetchQuery({ query: REMOVE_DOMAIN, variables: { domain } }), onSuccess }),
  };
}
