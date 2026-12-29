"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type {
  EnumKey,
  GuardianLinkSource,
  GuardianLinkStatus as GuardianLinkStatusEnum,
} from "@academyos/enums";

const GUARDIAN_LINKS = `
  query GuardianLinks($status: ApiGuardianLinkStatus, $student: ID) {
    guardianLinks(status: $status, student: $student) {
      pending
      links { _id student studentName studentCode email name phone status source claimed matchesContact reason decidedAt createdAt }
    }
  }
`;
const ADD_GUARDIAN_LINK = `mutation AddGuardianLink($input: ApiAddGuardianLinkInput!) { addGuardianLink(input: $input) { success message } }`;
const DECIDE_GUARDIAN_LINK = `mutation DecideGuardianLink($link: ID!, $approve: Boolean!, $reason: String) { decideGuardianLink(link: $link, approve: $approve, reason: $reason) { success message } }`;
const REVOKE_GUARDIAN_LINK = `mutation RevokeGuardianLink($link: ID!, $reason: String!) { revokeGuardianLink(link: $link, reason: $reason) { success message } }`;

export type GuardianLinkStatus = EnumKey<typeof GuardianLinkStatusEnum>;
export type GuardianLink = {
  _id: string;
  student: string;
  studentName: string;
  studentCode: string | null;
  email: string;
  name: string | null;
  phone: string | null;
  status: GuardianLinkStatus;
  source: EnumKey<typeof GuardianLinkSource>;
  claimed: boolean;
  matchesContact: boolean;
  reason: string | null;
  decidedAt: string | null;
  createdAt: string;
};

export function useGuardianLinks(filter: { status?: GuardianLinkStatus | null; student?: string | null } = {}) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["guardian-links", subdomain, filter.status ?? null, filter.student ?? null],
    queryFn: () =>
      fetchQuery<{ guardianLinks: { pending: number; links: GuardianLink[] } }>({
        query: GUARDIAN_LINKS,
        variables: { status: filter.status ?? null, student: filter.student ?? null },
      }).then((data) => data.guardianLinks),
  });
}

export function useGuardianLinkActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["guardian-links", subdomain] });
  return {
    add: useMutation({
      mutationFn: (input: { student: string; email: string; name?: string | null; phone?: string | null }) =>
        fetchQuery<{ addGuardianLink: { message: string } }>({ query: ADD_GUARDIAN_LINK, variables: { input } }),
      onSuccess,
    }),
    decide: useMutation({
      mutationFn: (variables: { link: string; approve: boolean; reason: string | null }) =>
        fetchQuery({ query: DECIDE_GUARDIAN_LINK, variables: { link: variables.link, approve: variables.approve, reason: variables.reason } }),
      onSuccess,
    }),
    revoke: useMutation({
      mutationFn: (variables: { link: string; reason: string }) =>
        fetchQuery({ query: REVOKE_GUARDIAN_LINK, variables: { link: variables.link, reason: variables.reason } }),
      onSuccess,
    }),
  };
}
